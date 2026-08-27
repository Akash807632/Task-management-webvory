import { STATUS_STYLES, statusLabel } from '../utils/constants'

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] || STATUS_STYLES.pending
      }`}
    >
      {statusLabel(status)}
    </span>
  )
}
