'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import type { Tables } from '@/types/database'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'

type Props = { assignmentId: string; courseId: string; initialMaterialId: string | null }
type LinkedMaterial = Pick<Tables<'materials'>, 'id' | 'title' | 'processing_error'>

export function AssignmentDocument({ assignmentId, courseId, initialMaterialId }: Props) {

    const [material, setMaterial] = useState<LinkedMaterial | null>(null)
    const [file, setFile] = useState<File | null>(null)
    const [uploading, setUploading] = useState(false)
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        async function load() {
            if (!initialMaterialId) {
                setLoading(false)
                return
            }
            const { data } = await createClient()
                .from('materials')
                .select('id, title, processing_error')
                .eq('id', initialMaterialId)
                .single()

            setMaterial(data)
            setLoading(false)
        }
        load()
    }, [initialMaterialId])

    async function link(materialId: string | null) {
        const res = await fetch(`/api/assignments/${assignmentId}/document`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ materialId }),
        })
        return res.ok
    }

    async function handleUpload() {
        if (!file) {
            setError('Please choose a file')
            return
        }
        setUploading(true)
        setError('')

        try {
            const formData = new FormData()
            formData.append('file', file)
            formData.append('courseId', courseId)
            formData.append('type', 'assignment_doc')

            const res = await fetch('/api/materials', { method: 'POST', body: formData })
            const json = await res.json()
            if (!res.ok) {
                setError(json.error ?? 'Upload failed')
                return
            }

            if (!(await link(json.material.id))) {
                setError("Uploaded, but couldn't link it. Try again.")
                return
            }

            setMaterial(json.material)
            setFile(null)
        } catch (err) {
            console.error('upload failed', err)
            setError('Could not reach the server')
        } finally {
            setUploading(false)
        }
    }

    async function handleRemove() {
        setError('')
        if (!(await link(null))) {
            setError('Could not remove the document')
            return
        }
        setMaterial(null)
    }

    return (
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900">Assignment document</h2>
            <p className="mt-1 text-sm text-gray-500">
                Upload the assignment sheet so draft checks use its real requirements.
            </p>

            {loading ? (
                <p className="mt-4 text-sm text-gray-500">Loading...</p>
            ) : material ? (
                <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between gap-4 rounded-lg border border-gray-100 bg-gray-50 p-3">
                        <Link href={`/materials/${material.id}`} className="min-w-0 truncate text-sm font-medium text-blue-600 hover:underline">
                            {material.title}
                        </Link>
                        <Button variant="outline" onClick={handleRemove}>Remove</Button>
                    </div>
                    {material.processing_error && (
                        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                            Couldn&apos;t read text from this file, so draft checks will use the title and description only.
                        </p>
                    )}
                </div>
            ) : (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                    <label htmlFor="assignmentFile" className="sr-only">Assignment file</label>
                    <input
                        id="assignmentFile"
                        type="file"
                        accept=".pdf,.docx,.txt"
                        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        className="block w-full text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-medium file:text-blue-700 hover:file:bg-blue-100"
                    />
                    <Button onClick={handleUpload} disabled={!file} isLoading={uploading}>Upload</Button>
                </div>
            )}

            {uploading && <p className="mt-2 text-xs text-gray-500">Uploading and reading the file, this can take a few seconds...</p>}
            {error && <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        </div>
    )
}
