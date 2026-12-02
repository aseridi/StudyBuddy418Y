import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { validateProfile } from '@/components/settings/profile-validation'

export async function PUT(request: NextRequest) {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()
  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 })
  }
  const result = validateProfile(body)
  if (result.error !== undefined) {
    return NextResponse.json({ error: result.error }, { status: 400 })
  }

  const { data: profile, error } = await supabase
    .from('profiles')
    .update({
      full_name: result.values.full_name,
      current_semester: result.values.current_semester || null,
      timezone: result.values.timezone,
    })
    .eq('id', user.id)
    .select('*')
    .maybeSingle()

  if (error) {
    console.error('Profile update failed:', error)
    return NextResponse.json({ error: 'Unable to save your profile. Please try again.' }, { status: 500 })
  }
  if (!profile) {
    return NextResponse.json({ error: 'Your profile could not be found.' }, { status: 404 })
  }
  return NextResponse.json({ profile })
}
