import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Button from '../components/Button'
import Select from '../components/Select'
import StatusBadge from '../components/StatusBadge'
import PriorityBadge from '../components/PriorityBadge'
import Spinner from '../components/Spinner'
import ErrorMessage from '../components/ErrorMessage'
import TaskForm from '../components/TaskForm'
import ConfirmDialog from '../components/ConfirmDialog'
import { useAuth } from '../hooks/useAuth'
import {
  fetchTask, updateTask, deleteTask,
  fetchComments, addComment,
  fetchActivity,
  fetchAttachments, uploadAttachment, deleteAttachment,
} from '../services/tasks'
import { fetchUsers } from '../services/users'
import { getToken } from '../services/api'
import { STATUSES, PRIORITIES } from '../utils/constants'
import { formatDate, formatDateTime, isOverdue } from '../utils/dates'

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export default function TaskDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [task, setTask] = useState(null)
  const [users, setUsers] = useState([])
  const [comments, setComments] = useState([])
  const [activity, setActivity] = useState([])
  const [attachments, setAttachments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [newComment, setNewComment] = useState('')
  const [commentBusy, setCommentBusy] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleteBusy, setDeleteBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef(null)

  const load = () => {
    setLoading(true)
    setError('')
    Promise.all([fetchTask(id), fetchComments(id), fetchActivity(id), fetchAttachments(id), fetchUsers()])
      .then(([taskData, commentsData, activityData, attachmentsData, usersData]) => {
        setTask(taskData)
        setComments(commentsData)
        setActivity(activityData)
        setAttachments(attachmentsData)
        setUsers(usersData)
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [id])

  const quickUpdate = async (field, value) => {
    try {
      const updated = await updateTask(id, { [field]: value })
      setTask(updated)
      fetchActivity(id).then(setActivity).catch(() => {})
    } catch (err) {
      setError(err.message)
    }
  }

  const handleComment = async (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    setCommentBusy(true)
    try {
      await addComment(id, newComment.trim())
      setNewComment('')
      fetchComments(id).then(setComments)
    } catch (err) {
      setError(err.message)
    } finally {
      setCommentBusy(false)
    }
  }

  const handleUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    setError('')
    try {
      await uploadAttachment(id, file)
      fetchAttachments(id).then(setAttachments)
      fetchActivity(id).then(setActivity).catch(() => {})
    } catch (err) {
      setError(err.message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  const handleDownload = async (attachment) => {
    // fetch with the auth header, then trigger a browser download
    try {
      const res = await fetch(`/api/attachments/${attachment.id}/download`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      })
      if (!res.ok) throw new Error('Download failed')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = attachment.filename
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.message)
    }
  }

  const handleDelete = async () => {
    setDeleteBusy(true)
    try {
      await deleteTask(id)
      navigate('/tasks')
    } catch (err) {
      setError(err.message)
      setConfirmDelete(false)
    } finally {
      setDeleteBusy(false)
    }
  }

  if (loading) return <Spinner />
  if (!task)
    return (
      <div>
        <ErrorMessage error={error || 'Task not found'} />
        <Link to="/tasks" className="mt-4 inline-block text-sm text-indigo-600 hover:underline">
          Back to tasks
        </Link>
      </div>
    )

  return (
    <div className="mx-auto max-w-4xl">
      <Link to="/tasks" className="text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300">
        &larr; Back to tasks
      </Link>

      <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold">{task.title}</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Created by {task.creator ? task.creator.name : 'unknown'} on {formatDate(task.created_at)} · last
            updated {formatDateTime(task.updated_at)}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => setEditOpen(true)}>Edit</Button>
          <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>Delete</Button>
        </div>
      </div>

      <ErrorMessage error={error} />

      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <h2 className="mb-2 text-sm font-semibold text-gray-500 dark:text-gray-400">Description</h2>
            {task.description ? (
              <p className="whitespace-pre-wrap text-sm">{task.description}</p>
            ) : (
              <p className="text-sm italic text-gray-400">No description</p>
            )}
          </section>

          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">
              Attachments ({attachments.length})
            </h2>
            <div className="space-y-2">
              {attachments.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between rounded-md border border-gray-100 px-3 py-2 text-sm dark:border-gray-800"
                >
                  <button
                    onClick={() => handleDownload(att)}
                    className="truncate text-left font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                  >
                    {att.filename}
                  </button>
                  <div className="ml-2 flex shrink-0 items-center gap-3 text-xs text-gray-400">
                    <span>{formatSize(att.size)}</span>
                    {(user?.role === 'admin' || att.user_id === user?.id) && (
                      <button
                        onClick={() => deleteAttachment(att.id).then(() => fetchAttachments(id).then(setAttachments)).catch((err) => setError(err.message))}
                        className="text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {attachments.length === 0 && <p className="text-sm italic text-gray-400">No attachments</p>}
            </div>
            <input ref={fileRef} type="file" className="hidden" onChange={handleUpload} />
            <Button
              variant="secondary"
              size="sm"
              className="mt-3"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? 'Uploading...' : 'Upload file'}
            </Button>
            <span className="ml-2 text-xs text-gray-400">Max 5 MB</span>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">
              Comments ({comments.length})
            </h2>
            <div className="space-y-3">
              {comments.map((c) => (
                <div key={c.id} className="rounded-md bg-gray-50 p-3 dark:bg-gray-800">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-sm font-medium">{c.user ? c.user.name : 'Unknown'}</span>
                    <span className="text-xs text-gray-400">{formatDateTime(c.created_at)}</span>
                  </div>
                  <p className="text-sm">{c.comment}</p>
                </div>
              ))}
              {comments.length === 0 && <p className="text-sm italic text-gray-400">No comments yet</p>}
            </div>
            <form onSubmit={handleComment} className="mt-3 flex gap-2">
              <input
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 dark:border-gray-600 dark:bg-gray-800"
              />
              <Button type="submit" size="sm" disabled={commentBusy || !newComment.trim()}>
                {commentBusy ? '...' : 'Post'}
              </Button>
            </form>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">Details</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-500">Status</span>
                <StatusBadge status={task.status} />
              </div>
              <Select
                value={task.status}
                onChange={(e) => quickUpdate('status', e.target.value)}
                options={STATUSES}
              />
              <div className="flex items-center justify-between pt-1">
                <span className="text-gray-500">Priority</span>
                <PriorityBadge priority={task.priority} />
              </div>
              <Select
                value={task.priority}
                onChange={(e) => quickUpdate('priority', e.target.value)}
                options={PRIORITIES}
              />
              <div className="flex items-center justify-between pt-1">
                <span className="text-gray-500">Assignee</span>
              </div>
              <Select
                value={task.assigned_to ?? ''}
                onChange={(e) => quickUpdate('assigned_to', e.target.value ? Number(e.target.value) : null)}
                placeholder="Unassigned"
                options={users.map((u) => ({ value: u.id, label: u.name }))}
              />
              <div className="flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                <span className="text-gray-500">Due date</span>
                <span className={isOverdue(task) ? 'font-medium text-red-600' : ''}>
                  {formatDate(task.due_date)}
                  {isOverdue(task) && ' (overdue)'}
                </span>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900">
            <h2 className="mb-3 text-sm font-semibold text-gray-500 dark:text-gray-400">Activity</h2>
            <div className="space-y-3">
              {activity.map((a) => (
                <div key={a.id} className="border-l-2 border-gray-200 pl-3 text-xs dark:border-gray-700">
                  <p className="text-gray-700 dark:text-gray-300">
                    <span className="font-medium">{a.user ? a.user.name : 'Someone'}</span> {a.details || a.action}
                  </p>
                  <p className="mt-0.5 text-gray-400">{formatDateTime(a.created_at)}</p>
                </div>
              ))}
              {activity.length === 0 && <p className="text-sm italic text-gray-400">No activity yet</p>}
            </div>
          </section>
        </div>
      </div>

      <TaskForm
        open={editOpen}
        onClose={() => setEditOpen(false)}
        onSaved={(updated) => { setTask(updated); fetchActivity(id).then(setActivity).catch(() => {}) }}
        users={users}
        task={task}
      />
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        busy={deleteBusy}
        title="Delete task"
        message={`This will permanently delete "${task.title}" along with its comments and attachments.`}
      />
    </div>
  )
}
