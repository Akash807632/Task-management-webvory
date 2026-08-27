import { PRIORITY_STYLES, priorityLabel } from '../utils/constants'

export default function PriorityBadge({ priority }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium
      }`}
    >
      {priorityLabel(priority)}
    </span>
  )
}
