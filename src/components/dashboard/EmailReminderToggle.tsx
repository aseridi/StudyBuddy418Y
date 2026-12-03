'use client'

import { useState } from "react"
import { useAuth } from "@/contexts/AuthContext"
import { emailRemindersOn } from "@/lib/notifications-preferences"

export function EmailReminderToggle() {
    const {profile, refreshProfile} = useAuth()

    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const enabled = emailRemindersOn(profile?.notification_preferences ?? null)


    async function handleToggle() {
        setSaving(true)
        setError('')

        try {
            const res = await fetch('/api/profile/notifications', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ emailReminders: !enabled }),
            })
            if (!res.ok) {
                setError('Could not save, try again')
                return
            }
            await refreshProfile()
        } catch (err) {
            console.error('preference update error', err)
            setError('Could not save, try again')
        } finally {
            setSaving(false)
        }
    }
    return (
            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="font-semibold text-gray-900">Email reminders</h2>
                        <p id="emailRemindersHint" className="mt-1 text-sm text-gray-500">
                            Emails 7, 3 and 1 days before each due date. Due soon still shows here either way.
                        </p>
                    </div>
                    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                        <span className="sr-only">Email reminders</span>
                        <input
                            type="checkbox"
                            role="switch"
                            className="peer sr-only"
                            checked={enabled}
                            onChange={handleToggle}
                            disabled={saving}
                            aria-describedby="emailRemindersHint"
                        />
                        <span className="h-6 w-11 rounded-full bg-gray-300 transition-colors peer-checked:bg-blue-600 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 peer-disabled:opacity-50" />
                        <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
                    </label>
                </div>
                <p className="mt-3 text-sm font-medium text-gray-700">{enabled ? 'On' : 'Off'}</p>
                {error && <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">{error}</p>}
            </section>
        )
}

