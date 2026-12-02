export const timezones = [
  { value: 'America/New_York', label: 'Eastern time' },
  { value: 'America/Chicago', label: 'Central time' },
  { value: 'America/Denver', label: 'Mountain time' },
  { value: 'America/Phoenix', label: 'Arizona time' },
  { value: 'America/Los_Angeles', label: 'Pacific time' },
  { value: 'America/Anchorage', label: 'Alaska time' },
  { value: 'Pacific/Honolulu', label: 'Hawaii time' },
] as const

export type ProfileFields = {
  full_name: string
  current_semester: string
  timezone: string
}

export function validateProfile(body: unknown):
  | { values: ProfileFields; error?: never }
  | { error: string; values?: never } {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Enter a name, semester, and time zone.' }
  }
  const fields = body as Record<string, unknown>
  if (typeof fields.full_name !== 'string' || !fields.full_name.trim()) {
    return { error: 'Full name is required.' }
  }
  if (fields.full_name.trim().length > 100) {
    return { error: 'Full name must be 100 characters or fewer.' }
  }
  if (typeof fields.current_semester !== 'string' || fields.current_semester.trim().length > 100) {
    return { error: 'Semester must be text with 100 characters or fewer.' }
  }
  if (typeof fields.timezone !== 'string' || fields.timezone.length > 100) {
    return { error: 'Choose a valid time zone.' }
  }
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: fields.timezone })
  } catch {
    return { error: 'Choose a valid time zone.' }
  }
  return { values: {
    full_name: fields.full_name.trim().replace(/\s+/g, ' '),
    current_semester: fields.current_semester.trim(),
    timezone: fields.timezone,
  } }
}
