import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { isUuid } from '@/lib/utils'
import { error } from 'console'

export async function PATCH(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    const {id} = await params
    const supabase = await createClient()
    const{data:{user}} = await supabase.auth.getUser()
    if(!user) {
        return NextResponse.json({error: 'Unauthorized'}, {status: 401})
    }
    if(!isUuid(id)) {
        return NextResponse.json({error: 'invalid assignment id'}, {status: 400})
    }

    let body
    try {
        body = await request.json()
    } catch {
        return NextResponse.json({error: 'invalid JSON'}, {status: 400})
    }

    const materialId = body.materialId
    if(materialId !== null && (typeof materialId !== 'string' || !isUuid(materialId))) {
        return NextResponse.json({error: 'invalid material id'}, {status: 400})
    }

    const {data: assignment, error: assignmentError} = await supabase
    .from('assignments')
    .select('id, course_id')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

    if(assignmentError || !assignment) {
        console.error('assignment not found', assignmentError)
        return NextResponse.json({error: 'assignment not found'}, {status: 404})
    }

    if(materialId !== null){
        const {data: material, error: materialError} = await supabase
        .from('materials')
        .select('id')
        .eq('id', materialId)
        .eq('course_id', assignment.course_id)
        .eq('user_id', user.id)
        .single()

        if (materialError || !material) {
            console.error('material not found', materialError)
            return NextResponse.json({error: 'material not found'}, {status: 404})
        }
    }

    const {data: updated, error: updatedError} = await supabase
    .from('assignments')
    .update( {material_id: materialId})
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

    if(updatedError) {
        console.error('failed to link document', updatedError)
        return NextResponse.json({error: 'failed to link document'}, {status: 500})
    }

    return NextResponse.json({assignment: updated})

}