import { Link } from 'react-router-dom'
import StatusBadge from './StatusBadge'
import PriorityBadge from './PriorityBadge'
import { formatDate, isOverdue } from '../utils/dates'

export default function TaskCard({ task, draggable = false, onDragStart }) {
  return (
    <Link
      to={`/tasks/${task.id}`}
      draggable={draggable}
      onDragStart={onDragStart}
      className="block rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md dark:border-gray-700 dark:bg-gray-900"
    >
      <p className="mb-2 text-sm font-medium leading-snug">{task.title}</p>
      <div className="mb-2 flex flex-wrap gap-1.5">
        <PriorityBadge priority={task.priority} />
        {isOverdue(task) && (
          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900/40 dark:text-red-300">
            Overdue
          </span>
        )}
      </div>
      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
        <span>{task.assignee ? task.assignee.name : 'Unassigned'}</span>
        <span>{formatDate(task.due_date)}</span>
      </div>
    </Link>
  )
}
