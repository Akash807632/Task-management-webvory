export default function EmptyState({ title = 'Nothing here', message, action }) {
  return (
    <div className="py-8 text-center">
      <p className="font-medium text-gray-700 dark:text-gray-300">{title}</p>
      {message && <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
