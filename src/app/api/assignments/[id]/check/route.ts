import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { checkDraft, DraftCheckInput } from '@/lib/ai/deepseek'
import { isUuid } from '@/lib/utils'


export async function POST(request: NextRequest,
    {params}: {params: Promise<{id: string}>}
) {
    const {id} = await params
    const supabase = await createClient()
    const {data: {user}} = await supabase.auth.getUser()

    if(!user) {
        return NextResponse.json({error: 'Unauthorized'}, {status: 401})
    }
    if(!isUuid(id)) {
        return NextResponse.json({error: 'session not found'}, {status: 404})
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({error: 'invalid JSON'}, {status: 400})
    }

    if(typeof body.content !== 'string') {
        return NextResponse.json({error: 'content must be a string'}, {status: 400})
    }


    const content = body.content.trim()

    if(content.length < 50 || content.length > 20000){
        return NextResponse.json({error: 'draft must be between 50 and 20,000 characters'}, {status: 400})
    }

    const {data: assignment, error: assignmentError} = await supabase
    .from('assignments')
    .select('id, title, description, material_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

    if(assignmentError || !assignment ) {
        return NextResponse.json({error: 'Assignment not found'}, { status: 404})
    }

    let documentText: string | null = null
    if(assignment.material_id) {
        const {data: material} = await supabase
        .from('materials')
        .select('raw_text')
        .eq('id', assignment.material_id)
        .eq('user_id', user.id)
        .single()
    
        documentText = material?.raw_text ?? null
    }


    const input: DraftCheckInput = {
        title: assignment.title,
        description: assignment.description,
        document: documentText,
        draft: content
    }

    let result 
    try {
        result = await checkDraft(input)
    } catch (err) {
        console.error('AI draft check failed', err)
        return NextResponse.json({error: 'the study assistant failed to check the draft, please try again'}, {status: 502})
    }

    const {data: submission, error: submissionError} = await supabase
    .from('work_submissions')
    .insert({
        assignment_id: id,
        user_id: user.id,
        submission_type: 'draft',
        content,
        validation_score: result.score,
        requirements_met: result.met,
        requirements_missing: result.missing,
        validation_feedback: result.feedback,
        validation_suggestions: result.suggestions,
        validation_timestamp: new Date().toISOString(),
        word_count: content.split(/\s+/).length
    })
    .select()
    .single()

    if(submissionError) {
        console.error('failed to save response', submissionError)
        return NextResponse.json({error: 'failed to save response'}, {status: 500})
    }

    return NextResponse.json({submission}, {status: 201})

}