
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Tables } from '@/types/database'
import Link from 'next/link'
import { getStatusStyle } from '@/lib/assignment-status'
import { AssignmentFilters } from '@/components/assignments/AssignmentFilters'

type AssignmentWithCourse = Tables<'assignments'> & {
    courses: { name: string } | null
}

const priorityOrder: Record<string, number> = {
    high: 3,
    medium: 2,
    low: 1,
}

export default function AssignmentsPage() {
    const [assignments, setAssignments] = useState<AssignmentWithCourse[]>([])
    const [courses, setCourses] = useState<{ id: string; name: string }[]>([])
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(true)

    const [courseFilter, setCourseFilter] = useState('all')
    const [statusFilter, setStatusFilter] = useState('all')
    const [sortBy, setSortBy] = useState('due_date')

    useEffect(() => {
        async function load() {
            const supabase = createClient()

            const [assignmentResult, courseResult] = await Promise.all([
                supabase
                    .from('assignments')
                    .select('*, courses(name)')
                    .order('due_date', { ascending: true }),

                supabase
                    .from('courses')
                    .select('id, name')
                    .order('name', { ascending: true }),
            ])

            if (assignmentResult.error || courseResult.error) {
                setError(
                    assignmentResult.error?.message ||
                    courseResult.error?.message ||
                    'Failed to load assignments'
                )
                setLoading(false)
                return
            }

            setAssignments(assignmentResult.data ?? [])
            setCourses(courseResult.data ?? [])
            setLoading(false)
        }

        load()
    }, [])

    if (loading) {
        return <p className="text-gray-500">Loading assignments...</p>
    }

    if (error) {
        return (
            <p className="rounded-lg bg-red-50 p-4 text-red-700">
                Error: {error}
            </p>
        )
    }

    // Filter assignments by course and status
    const filteredAssignments = assignments.filter((assignment) => {
        const matchesCourse =
            courseFilter === 'all' ||
            assignment.course_id === courseFilter

        const matchesStatus =
            statusFilter === 'all' ||
            (assignment.status ?? 'not_started') === statusFilter

        return matchesCourse && matchesStatus
    })

    // Sort filtered assignments
    filteredAssignments.sort((a, b) => {
        const dueDateDifference =
            new Date(a.due_date).getTime() -
            new Date(b.due_date).getTime()

        if (sortBy === 'priority') {
            const priorityA = priorityOrder[a.priority ?? 'medium'] ?? 0
            const priorityB = priorityOrder[b.priority ?? 'medium'] ?? 0

            return priorityB - priorityA || dueDateDifference
        }

        return dueDateDifference
    })

    const now = new Date()

    return (
        <div className="mx-auto max-w-5xl">
            <div className="mb-6 flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">
                    Assignments
                </h1>

                <Link
                    href="/assignments/new"
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                    + Add assignment
                </Link>
            </div>

            <AssignmentFilters
                courses={courses}
                courseFilter={courseFilter}
                statusFilter={statusFilter}
                sortBy={sortBy}
                setCourseFilter={setCourseFilter}
                setStatusFilter={setStatusFilter}
                setSortBy={setSortBy}
            />

            {assignments.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
                    <p className="text-gray-600">
                        No assignments yet.
                    </p>

                    <Link
                        href="/assignments/new"
                        className="mt-2 inline-block font-medium text-blue-600 hover:underline"
                    >
                        Add your first assignment
                    </Link>
                </div>
            ) : filteredAssignments.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-gray-300 bg-white p-12 text-center">
                    <p className="text-gray-600">
                        No assignments match these filters
                    </p>
                </div>
            ) : (
                <ul className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                    {filteredAssignments.map((a) => {
                        const status = getStatusStyle(a.status)
                        const due = new Date(a.due_date)

                        // Completed assignments cannot be overdue
                        const overdue =
                            due < now && a.status !== 'completed'

                        return (
                            <li key={a.id}>
                                <Link
                                    href={`/assignments/${a.id}`}
                                    className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-gray-50"
                                >
                                    <div className="min-w-0">
                                        <p
                                            className={`truncate font-medium ${
                                                a.status === 'completed'
                                                    ? 'text-gray-400 line-through'
                                                    : 'text-gray-900'
                                            }`}
                                        >
                                            {a.title}
                                        </p>

                                        <p className="text-sm text-gray-500">
                                            {a.courses?.name ?? 'No course'} ·{' '}

                                            <span className={overdue ? 'font-medium text-red-600' : ''}>
                                                Due{' '}
                                                {due.toLocaleString([], {
                                                    dateStyle: 'medium',
                                                    timeStyle: 'short',
                                                })}
                                            </span>
                                        </p>

                                        <p className="mt-1 text-xs capitalize text-gray-500">
                                            Priority: {a.priority ?? 'medium'}
                                        </p>
                                    </div>

                                    <div className="flex shrink-0 flex-wrap justify-end gap-2">
                                        {overdue && (
                                            <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
                                                Overdue
                                            </span>
                                        )}

                                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${status.className}`}>
                                            {status.label}
                                        </span>
                                    </div>
                                </Link>
                            </li>
                        )
                    })}
                </ul>
            )}
        </div>
    )
}
