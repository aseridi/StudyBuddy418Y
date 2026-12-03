import { createClient } from '@/lib/supabase/server'
import { NextResponse, type NextRequest } from 'next/server'

export async function PATCH(
    request:NextRequest
) {
    
    const supabase = await createClient()

    const {data:{user}} = await supabase.auth.getUser()
    if(!user) {
        return NextResponse.json({error: 'Unauthorized'}, {status: 401})
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({error: 'invalid JSON'}, {status: 400})
    }

    if(typeof body.emailReminders !== 'boolean') {
        return NextResponse.json({error: 'invalid input'}, {status: 400})
    }

    const{data: pref, error: prefError} = await supabase
    .from('profiles')
    .select('notification_preferences')
    .eq('id', user.id)
    .single()

    if(prefError) {
        console.error('could not load preferences', prefError)
        return NextResponse.json({error: 'could not load preferences'}, {status: 500})
    }

    const current = pref?.notification_preferences
    const base = current && typeof current === 'object' && !Array.isArray(current) ? current: {}
    const next = { ...base, email_reminders: body.emailReminders}

    const{data: update, error: updateError} = await supabase
    .from('profiles')
    .update({notification_preferences: next})
    .eq('id', user.id)
    .select('notification_preferences')
    .single()

    if(updateError) {
        console.error('could not update preferences', updateError)
        return NextResponse.json({error: 'could not update preferences'}, {status: 500})
    }

    return NextResponse.json({notificationPreferences: update.notification_preferences})
}