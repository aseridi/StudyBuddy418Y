import { createAdminClient } from '@/lib/supabase/admin'
import { NextResponse, type NextRequest } from 'next/server'
import { Resend } from 'resend'



function escapeHtml(text: string) {
    return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
}

function formatDue(iso: string, timeZone: string | null) {
    const options = { dateStyle: 'medium', timeStyle: 'short' } as const 
    try {
        return new Date(iso).toLocaleString('en-US', { ...options, timeZone: timeZone ?? 'America/New_York' })
    } catch {
        return new Date(iso).toLocaleString('en-US', { ...options, timeZone: 'America/New_York'})
    }
}

export async function GET(request:NextRequest) {
    
    const secret = process.env.CRON_SECRET
    if(!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
        return NextResponse.json({error: 'Unauthorized'}, {status: 401})
    }

    const admin = createAdminClient()

    const now = new Date()
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000)

    const { data: due, error: dueError} = await admin
    .from('assignments')
    .select('id, title, due_date, user_id, courses(name, is_active), profiles(email, notification_email, timezone)')
    .gte('due_date', now.toISOString())
    .lte('due_date', in24h.toISOString())
    .or('status.is.null,status.neq.completed')

    if(dueError) {
        console.error('reminders: failed to load assignment', dueError)
        return NextResponse.json({error: 'failed to load assignments'}, {status: 500})
    }

    const active = (due ?? []).filter((a) => a.courses?.is_active !==false)
    const ids = active.map((a) => a.id)

    const {data: sent} = await admin
    .from('notifications')
    .select('assignment_id')
    .eq('channel', 'email')
    .in('assignment_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000'])

    const alreadySent = ( sent ?? []).map((n) => n.assignment_id)
    const toSend = active.filter((a) => !alreadySent.includes(a.id))

        const resendKey = process.env.RESEND_API_KEY
    if (!resendKey) {
        return NextResponse.json({ error: 'RESEND_API_KEY is not set' }, { status: 500 })
    }
    const resend = new Resend(resendKey)
    const appUrl = request.nextUrl.origin

    const byUser = new Map<string, typeof toSend>()
    for (const a of toSend) {
        const list = byUser.get(a.user_id) ?? []
        list.push(a)
        byUser.set(a.user_id, list)
    }

    let emailsSent = 0
    let failed = 0

    for (const [userId, items] of byUser) {
        const profile = items[0].profiles
        const to = profile?.notification_email || profile?.email
        if (!to) continue

        const lines = items
            .map((a) => `<li><strong>${escapeHtml(a.title)}</strong> (${escapeHtml(a.courses?.name ?? 'No course')}), due ${formatDue(a.due_date, profile?.timezone ?? null)}</li>`)
            .join('')

        const { error: sendError } = await resend.emails.send({
            from: 'StudyBuddy <onboarding@resend.dev>',
            to,
            subject: items.length === 1 ? `Due soon: ${items[0].title}` : `${items.length} assignments due soon`,
            html: `<p>These assignments are due in the next 24 hours:</p><ul>${lines}</ul><p><a href="${appUrl}/assignments">Open StudyBuddy</a></p>`,
        })

        if (sendError) {
            console.error('reminders: send failed', userId, sendError)
            failed++
            continue
        }

        const { error: recordError } = await admin.from('notifications').insert(
            items.map((a) => ({
                user_id: userId,
                assignment_id: a.id,
                channel: 'email',
                notification_type: 'due_reminder',
                days_until_due: 1,
                title: `Due soon: ${a.title}`,
                message: `Due ${formatDue(a.due_date, profile?.timezone ?? null)}`,
                scheduled_for: now.toISOString(),
                sent_at: new Date().toISOString(),
                is_sent: true,
            }))
        )
        if (recordError) console.error('reminders: record failed', userId, recordError)

        emailsSent++
    }

    return NextResponse.json({ emailsSent, failed, assignments: toSend.length })
}