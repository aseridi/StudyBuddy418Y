
'use client'

import { ChevronDown } from 'lucide-react'

type Props = {
    courses: { id: string; name: string }[]
    courseFilter: string
    statusFilter: string
    sortBy: string
    setCourseFilter: (value: string) => void
    setStatusFilter: (value: string) => void
    setSortBy: (value: string) => void
}

export function AssignmentFilters({
    courses,
    courseFilter,
    statusFilter,
    sortBy,
    setCourseFilter,
    setStatusFilter,
    setSortBy,
}: Props) {
    const selectClass =
        'h-10 w-full appearance-none cursor-pointer rounded-lg border border-gray-300 bg-white py-2 pl-3 pr-10 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500'

    const arrowClass =
        'pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500'

    function clearFilters() {
        setCourseFilter('all')
        setStatusFilter('all')
        setSortBy('due_date')
    }

    return (
        <div className="mb-6 grid items-end gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4">

            {/* Course filter */}
            <div className="space-y-1">
                <label
                    htmlFor="courseFilter"
                    className="block text-sm font-medium text-gray-700"
                >
                    Course
                </label>

                <div className="relative">
                    <select
                        id="courseFilter"
                        className={selectClass}
                        value={courseFilter}
                        onChange={(e) => setCourseFilter(e.target.value)}
                    >
                        <option value="all">All courses</option>

                        {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                                {course.name}
                            </option>
                        ))}
                    </select>

                    <ChevronDown
                        className={arrowClass}
                        aria-hidden="true"
                    />
                </div>
            </div>

            {/* Status filter */}
            <div className="space-y-1">
                <label
                    htmlFor="statusFilter"
                    className="block text-sm font-medium text-gray-700"
                >
                    Status
                </label>

                <div className="relative">
                    <select
                        id="statusFilter"
                        className={selectClass}
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All</option>
                        <option value="not_started">Not started</option>
                        <option value="in_progress">In progress</option>
                        <option value="completed">Completed</option>
                    </select>

                    <ChevronDown
                        className={arrowClass}
                        aria-hidden="true"
                    />
                </div>
            </div>

            {/* Sort assignments */}
            <div className="space-y-1">
                <label
                    htmlFor="sortBy"
                    className="block text-sm font-medium text-gray-700"
                >
                    Sort by
                </label>

                <div className="relative">
                    <select
                        id="sortBy"
                        className={selectClass}
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option value="due_date">
                            Due date (soonest first)
                        </option>
                        <option value="priority">
                            Priority (high to low)
                        </option>
                    </select>

                    <ChevronDown
                        className={arrowClass}
                        aria-hidden="true"
                    />
                </div>
            </div>

            {/* Reset filters */}
            <button
                type="button"
                onClick={clearFilters}
                className="h-10 cursor-pointer rounded-lg border border-gray-300 px-4 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
                Clear filters
            </button>
        </div>
    )
}
