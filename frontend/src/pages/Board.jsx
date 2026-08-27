import { useEffect, useState } from 'react'
import Spinner from '../components/Spinner'
import ErrorMessage from '../components/ErrorMessage'
import TaskCard from '../components/TaskCard'
import { fetchTasks, updateTaskStatus } from '../services/tasks'
import { STATUSES } from '../utils/constants'

export default function Board() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(null)

  const load = () => {
    setLoading(true)
    setError('')
    // the board shows everything, so grab a big page
    fetchTasks({ limit: 100, sort_by: 'updated_at' })
      .then((data) => setTasks(data.items))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const handleDrop = async (e, status) => {
    e.preventDefault()
    setDragOver(null)
    const taskId = Number(e.dataTransfer.getData('taskId'))
    const task = tasks.find((t) => t.id === taskId)
    if (!task || task.status === status) return

    // update the UI right away, roll back if the request fails
    const previous = tasks
    setTasks(tasks.map((t) => (t.id === taskId ? { ...t, status } : t)))
    try {
      await updateTaskStatus(taskId, status)
    } catch (err) {
      setTasks(previous)
      setError(err.message)
    }
  }

  if (loading) return <Spinner />

  return (
    <div>
      <h1 className="mb-6 text-xl font-bold">Board</h1>
      <ErrorMessage error={error} onRetry={load} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {STATUSES.map((col) => {
          const columnTasks = tasks.filter((t) => t.status === col.value)
          return (
            <div
              key={col.value}
              onDragOver={(e) => { e.preventDefault(); setDragOver(col.value) }}
              onDragLeave={() => setDragOver(null)}
              onDrop={(e) => handleDrop(e, col.value)}
              className={`rounded-lg border-2 p-3 transition-colors ${
                dragOver === col.value
                  ? 'border-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30'
                  : 'border-transparent bg-gray-200/60 dark:bg-gray-900/60'
              }`}
            >
              <div className="mb-3 flex items-center justify-between px-1">
                <h2 className="text-sm font-semibold">{col.label}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                  {columnTasks.length}
                </span>
              </div>
              <div className="min-h-24 space-y-2">
                {columnTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('taskId', String(task.id))}
                  />
                ))}
                {columnTasks.length === 0 && (
                  <p className="py-6 text-center text-xs text-gray-400">Drop tasks here</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
