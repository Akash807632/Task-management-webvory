import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Spinner from '../components/Spinner'
import ErrorMessage from '../components/ErrorMessage'
import Pagination from '../components/Pagination'
import { fetchAuditLogs } from '../services/users'
import { formatDateTime } from '../utils/dates'

export default function AuditLog() {
  const [data, setData] = useState({ items: [], total: 0, pages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = () => {
    setLoading(true)
    setError('')
    fetchAuditLogs(page)
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [page])

  return (
    <div>
      <h1 className="mb-1 text-xl font-bold">Audit Log</h1>
      <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">
        Every action across the workspace, most recent first.
      </p>
      <ErrorMessage error={error} onRetry={load} />

      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-800">
                <tr>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">When</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">User</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Action</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Details</th>
                  <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Task</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.items.map((entry) => (
                  <tr key={entry.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">
                      {formatDateTime(entry.created_at)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium">
                      {entry.user ? entry.user.name : 'System'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 capitalize text-gray-600 dark:text-gray-300">
                      {entry.action}
                    </td>
                    <td className="max-w-md truncate px-4 py-3 text-gray-600 dark:text-gray-300">
                      {entry.details}
                    </td>
                    <td className="px-4 py-3">
                      {entry.task_id ? (
                        <Link to={`/tasks/${entry.task_id}`} className="text-indigo-600 hover:underline dark:text-indigo-400">
                          #{entry.task_id}
                        </Link>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))}
                {data.items.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                      No activity recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  )
}
