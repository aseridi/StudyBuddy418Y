'use client'

import { useState, type FormEvent } from 'react'
import type { Tables } from '@/types/database'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { timezones, validateProfile } from './profile-validation'

type Props = {
  profile: Tables<'profiles'>
  refreshProfile: () => Promise<void>
}

export function ProfileForm({ profile, refreshProfile }: Props) {
  const [fullName, setFullName] = useState(profile.full_name ?? '')
  const [semester, setSemester] = useState(profile.current_semester ?? '')
  const [timezone, setTimezone] = useState(profile.timezone ?? 'America/New_York')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const hasCustomTimezone = !timezones.some(option => option.value === timezone)

  function clearFeedback() {
    setError('')
    setSuccess('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    clearFeedback()
    const result = validateProfile({ full_name: fullName, current_semester: semester, timezone })
    if (result.error !== undefined) {
      setError(result.error)
      return
    }
    setSaving(true)
    try {
      const response = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.values),
      })
      const data = await response.json()
      if (!response.ok) {
        throw new Error(data.error || 'Unable to save your profile. Please try again.')
      }
      setFullName(data.profile.full_name ?? '')
      setSemester(data.profile.current_semester ?? '')
      setTimezone(data.profile.timezone ?? 'America/New_York')
      await refreshProfile()
      setSuccess('Your profile has been saved.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your profile. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Profile</h2>
        <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">Keep your name, semester, and preferred time zone up to date.</p>
      </div>
      <fieldset disabled={saving} className="space-y-5">
        <Input id="email" label="Email" type="email" value={profile.email} readOnly hint="Your sign-in email is read-only." />
        <Input id="full_name" label="Full name" autoComplete="name" required maxLength={100} value={fullName} onChange={event => { setFullName(event.target.value); clearFeedback() }} />
        <Input id="current_semester" label="Current semester" placeholder="e.g., Fall 2026" maxLength={100} value={semester} onChange={event => { setSemester(event.target.value); clearFeedback() }} hint="Optional. You can leave this blank between semesters." />
        <div className="space-y-1">
          <label htmlFor="timezone" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Time zone</label>
          <select id="timezone" required value={timezone} onChange={event => { setTimezone(event.target.value); clearFeedback() }} className="h-10 w-full rounded-lg border border-gray-300 bg-white px-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-800 dark:text-white">
            {hasCustomTimezone && <option value={timezone}>{timezone}</option>}
            {timezones.map(option => <option key={option.value} value={option.value}>{option.label} ({option.value})</option>)}
          </select>
        </div>
      </fieldset>
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      {success && <p role="status" className="text-sm text-green-700 dark:text-green-400">{success}</p>}
      <Button type="submit" isLoading={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
    </form>
  )
}
