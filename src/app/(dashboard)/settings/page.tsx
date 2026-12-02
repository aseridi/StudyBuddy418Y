'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { ProfileForm } from '@/components/settings/ProfileForm'
import { Button } from '@/components/ui/Button'

export default function SettingsPage() {
  const { profile, isLoading, refreshProfile } = useAuth()
  const [retrying, setRetrying] = useState(false)
  const [retryError, setRetryError] = useState('')

  async function retry() {
    setRetrying(true)
    setRetryError('')
    try {
      await refreshProfile()
    } catch {
      setRetryError('Unable to load your profile. Please try again.')
    } finally {
      setRetrying(false)
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Settings</h1>
        <p className="mt-1 text-gray-600 dark:text-gray-400">Manage your student profile.</p>
      </div>
      {isLoading ? (
        <p role="status" className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading your profile...
        </p>
      ) : profile ? (
        <ProfileForm key={profile.id} profile={profile} refreshProfile={refreshProfile} />
      ) : (
        <div className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-800">
          <p role="alert" className="text-gray-700 dark:text-gray-300">{retryError || 'Your profile could not be loaded. Try again to retrieve your saved details.'}</p>
          <Button onClick={retry} isLoading={retrying}>Try again</Button>
        </div>
      )}
    </div>
  )
}
