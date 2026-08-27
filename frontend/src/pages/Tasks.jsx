import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Table from '../components/Table'
import Pagination from '../components/Pagination'
import StatusBadge from '../components/StatusBadge'
import PriorityBadge from '../components/PriorityBadge'
import EmptyState from '../components/EmptyState'
import ErrorMessage from '../components/ErrorMessage'
import Spinner from '../components/Spinner'
import TaskForm from '../components/TaskForm'
import ConfirmDialog from '../components/ConfirmDialog'
import { useDebounce } from '../hooks/useDebounce'
import { fetchTasks, deleteTask } from '../services/tasks'
import { fetchUsers } from '../services/users'
import { STATUSES, PRIORITIES } from '../utils/constants'
import { formatDate, isOverdue } from '../utils/dates'

const columns = [
  { key: 'title', label: 'Task', sortable: true },
  { key: 'assignee', label: 'Assignee' },
  { key: 'priority', label: 'Priority', sortable: true },
  { key: 'status', label: 'Status', sortable: true },
  { key: 'due_date', label: 'Due', sortable: true },
  { key: 'created_at', label: 'Created', sortable: true },
  { key: 'updated_at', label: 'Updated', sortable: true },
  { key: 'actions', label: '' },
]

export default function Tasks() {
  const [data, setData] = useState({ items: [], total: 0, pages: 1 })
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [priority, setPriority] = useState('')
  const [assignee, setAssignee] = useState('')
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState('desc')
  const [page, setPage] = useState(1)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const debouncedSearch = useDebounce(search)
  const navigate = useNavigate()

  useEffect(() => {
    fetchUsers().then(setUsers).catch(() => {})
  }, [])

  const load = () => {
    setLoading(true)
    setError('')
    fetchTasks({
      search: debouncedSearch,
      status,
      priority,
      assignee,
      sort_by: sortBy,
      sort_order: sortOrder,
      page,
      limit: 10,
    })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [debouncedSearch, status, priority, assignee, sortBy, sortOrder, page])

  // jump back to page 1 whenever a filter changes
  useEffect(() => setPage(1), [debouncedSearch, status, priority, assignee])

  const handleSort = (key) => {
    if (sortBy === key) setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    else {
      setSortBy(key)
      setSortOrder('asc')
    }
  }

  const handleDelete = async () => {
    setDeleteBusy(true)
    try {
      await deleteTask(deleting.id)
      setDeleting(null)
      load()
    } catch (err) {
      setError(err.message)
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  const hasFilters = search || status || priority || assignee

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">Tasks</h1>
        <Button onClick={() => { setEditing(null); setFormOpen(true) }}>+ New Task</Button>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} />
        <Select value={status} onChange={(e) => setStatus(e.target.value)} placeholder="All statuses" options={STATUSES} />
        <Select value={priority} onChange={(e) => setPriority(e.target.value)} placeholder="All priorities" options={PRIORITIES} />
        <Select
          value={assignee}
          onChange={(e) => setAssignee(e.target.value)}
          placeholder="All assignees"
          options={users.map((u) => ({ value: u.id, label: u.name }))}
        />
      </div>

      <ErrorMessage error={error} onRetry={load} />

      {loading ? (
        <Spinner />
      ) : (
        <>
          <Table
            columns={columns}
            rows={data.items}
            onSort={handleSort}
            sortBy={sortBy}
            sortOrder={sortOrder}
            emptyState={
              <EmptyState
                title={hasFilters ? 'No tasks match your filters' : 'No tasks yet'}
                message={hasFilters ? 'Try changing or clearing the filters.' : 'Create your first task to get started.'}
                action={
                  !hasFilters && (
                    <Button size="sm" onClick={() => { setEditing(null); setFormOpen(true) }}>
                      + New Task
                    </Button>
                  )
                }
              />
            }
            renderRow={(task) => (
              <tr
                key={task.id}
                className="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/60"
                onClick={() => navigate(`/tasks/${task.id}`)}
              >
                <td className="max-w-xs px-4 py-3">
                  <p className="truncate font-medium">{task.title}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-600 dark:text-gray-300">
                  {task.assignee ? task.assignee.name : <span className="text-gray-400">Unassigned</span>}
                </td>
                <td className="px-4 py-3"><PriorityBadge priority={task.priority} /></td>
                <td className="px-4 py-3"><StatusBadge status={task.status} /></td>
                <td className={`whitespace-nowrap px-4 py-3 ${isOverdue(task) ? 'font-medium text-red-600' : 'text-gray-600 dark:text-gray-300'}`}>
                  {formatDate(task.due_date)}
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(task.created_at)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(task.updated_at)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="sm" onClick={() => { setEditing(task); setFormOpen(true) }}>
                    Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="text-red-600 dark:text-red-400" onClick={() => setDeleting(task)}>
                    Delete
                  </Button>
                </td>
              </tr>
            )}
          />
          <Pagination page={page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}

      <TaskForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={load}
        users={users}
        task={editing}
      />
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete task"
        message={`This will permanently delete "${deleting?.title}" along with its comments and attachments.`}
      />
    </div>
  )
}
