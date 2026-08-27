import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../components/ErrorMessage'
import StatusBadge from '../components/StatusBadge'
import PriorityBadge from '../components/PriorityBadge'
import { fetchDashboard, fetchTasks } from '../services/tasks'
import { formatDate, isOverdue } from '../utils/dates'

const cards = [
  { key: 'total', label: 'Total Tasks', color: 'text-gray-900 dark:text-gray-100' },
  { key: 'pending', label: 'Pending', color: 'text-yellow-600 dark:text-yellow-400' },
  { key: 'in_progress', label: 'In Progress', color: 'text-blue-600 dark:text-blue-400' },
  { key: 'completed', label: 'Completed', color: 'text-green-600 dark:text-green-400' },
  { key: 'overdue', label: 'Overdue', color: 'text-red-600 dark:text-red-400' },
  { key: 'my_tasks', label: 'Assigned to Me', color: 'text-indigo-600 dark:text-indigo-400' },
]

function StatCard({ label, value, color, loading }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      {loading ? (
        <div className="mt-2 h-7 w-12 animate-pulse rounded bg-gray-200 dark:bg-gray-700" />
      ) : (
        <p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p>
      )}
    </div>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    setError('')
    Promise.all([fetchDashboard(), fetchTasks({ limit: 6, sort_by: 'updated_at' })])
      .then(([statsData, tasksData]) => {
        setStats(statsData)
        setRecent(tasksData.items)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold">Dashboard</h1>
      <ErrorMessage error={error} onRetry={load} />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((card) => (
          <StatCard
            key={card.key}
            label={card.label}
            value={stats?.[card.key] ?? 0}
            color={card.color}
            loading={loading}
          />
        ))}
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Recently updated</h2>
          <Link to="/tasks" className="text-sm text-indigo-600 hover:underline dark:text-indigo-400">
            View all tasks
          </Link>
        </div>
        <div className="space-y-2">
          {recent.map((task) => (
            <Link
              key={task.id}
              to={`/tasks/${task.id}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-200 bg-white px-4 py-3 shadow-sm hover:shadow-md dark:border-gray-700 dark:bg-gray-900"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{task.title}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {task.assignee ? task.assignee.name : 'Unassigned'} · due {formatDate(task.due_date)}
                  {isOverdue(task) && <span className="ml-1 font-medium text-red-600">(overdue)</span>}
                </p>
              </div>
              <div className="flex gap-2">
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={task.status} />
              </div>
            </Link>
          ))}
          {!loading && recent.length === 0 && (
            <p className="py-6 text-center text-sm text-gray-500">No tasks yet.</p>
          )}
        </div>
      </div>
    </div>
  )
}
