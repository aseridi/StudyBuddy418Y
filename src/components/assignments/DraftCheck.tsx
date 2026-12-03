'use client'

import { useState, useEffect } from 'react'
import {createClient} from '@/lib/supabase/client'
import type { Tables } from '@/types/database'
import { Button } from '@/components/ui/Button'


type Props = {assignmentId: string}
type WorkSubmission = Tables<'work_submissions'>


function scoreStyle(pct: number) {
    if(pct>=70) return 'bg-green-100 text-green-800'
    if(pct>=40) return 'bg-amber-100 text-amber-800'
    return 'bg-red-100 text-red-900'
}

export function DraftCheck({assignmentId}: Props) {
    const [draft, setDraft] = useState('')
    const [checks, setChecks] = useState<WorkSubmission[]>([])
    const [checking, setChecking] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)
    const length = draft.trim().length
    const canCheck = length >= 50 && length <= 20000 && !checking


    useEffect(() => {
        async function load() {
            const{data, error} = await createClient()
            .from('work_submissions')
            .select('*')
            .eq('assignment_id', assignmentId)
            .eq('submission_type', 'draft')
            .order('validation_timestamp', {ascending: false})

            if(error) {
                setError(error.message)
                setLoading(false)
                return
            }
            setChecks(data)
            setLoading(false)
        }
        load()
    }, [assignmentId])

    async function handleCheck() {
        setChecking(true)
        setError('')
        try {
            const res = await fetch(`/api/assignments/${assignmentId}/check`, {
                method: 'POST',
                headers: {'Content-Type' :'application/json'},
                body: JSON.stringify({content: draft}),
            })

            const data = await res.json()
            if(!res.ok) {
                setError(data.error ?? 'assistant could not answer')
                return
            }
            setChecks([data.submission, ...checks])
        } catch (err) {
            console.error('send failed', err)
            setError('could not reach the assitant')
        } finally {
            setChecking(false)
        }
    }

    async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
        const picked = e.target.files?.[0]
        if(!picked) return
        if(picked.size > 200_000) {
            setError('file is too large (max 200 kb)')
            return
        }
        setError('')
        setDraft(await picked.text())
        e.target.value = ''
    }
    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">Check my draft</h2>
            <p className="mt-1 text-sm text-gray-500">
                Paste your draft to get feedback against this assignment. The assistant points out what to improve; it won&apos;t write it for you.
            </p>

            <label htmlFor="draft" className="sr-only">Draft</label>
            <input
                type="file"
                accept=".c, .h, .cpp, .py, .java, .js, .ts, .txt, .md, .tsx, .css"
                onChange={handleFile}
                aria-label="Load draft from file"
                className="mt-4 block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
            />
            <textarea
                id="draft"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={8}
                placeholder="Paste your draft here (at least 50 characters)"
                className="mt-4 w-full rounded-lg border border-gray-300 p-3 text-sm text-gray-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />

            <div className="mt-2 flex items-center justify-between gap-4">
                <span className={`text-xs ${length > 20000 ? 'text-red-600' : 'text-gray-500'}`}>
                    {length.toLocaleString()} / 20,000
                </span>
                <Button onClick={handleCheck} disabled={!canCheck} isLoading={checking}>
                    Check draft
                </Button>
            </div>

            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

            <div className="mt-6 space-y-4">
                {loading ? (
                    <p className="text-sm text-gray-500">Loading past checks...</p>
                ) : checks.length === 0 ? (
                    <p className="text-sm text-gray-500">No checks yet.</p>
                ) : (
                    checks.map((c) => {
                        const pct = Math.round((c.validation_score ?? 0) * 100)
                        return (
                            <div key={c.id} className="rounded-lg border border-gray-100 bg-gray-50 p-4">
                                <div className="flex items-center justify-between">
                                    <span className={`rounded-md px-2 py-0.5 text-sm font-semibold ${scoreStyle(pct)}`}>
                                        {pct}%
                                    </span>
                                    {c.validation_timestamp && (
                                        <span className="text-xs text-gray-500">
                                            {new Date(c.validation_timestamp).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-2 text-sm text-gray-700">{c.validation_feedback}</p>
                                {c.requirements_met.length > 0 && (
                                    <div className="mt-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-green-700">Met</p>
                                        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                                            {c.requirements_met.map((r, i) => <li key={i}>{r}</li>)}
                                        </ul>
                                    </div>
                                )}
                                {c.requirements_missing.length > 0 && (
                                    <div className="mt-3">
                                        <p className="text-xs font-semibold uppercase tracking-wide text-red-700">Missing or weak</p>
                                        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                                            {c.requirements_missing.map((r, i) => <li key={i}>{r}</li>)}
                                        </ul>
                                    </div>
                                )}
                                {c.validation_suggestions.length > 0 && (
                                    <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-gray-500">Suggestions</p>
                                )}
                                {c.validation_suggestions.length > 0 && (
                                    <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
                                        {c.validation_suggestions.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                )}
                            </div>
                        )
                    })
                )}
            </div>
        </div>
    )
}