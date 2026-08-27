import { useEffect, useState } from 'react'
import Button from '../components/Button'
import Input from '../components/Input'
import Select from '../components/Select'
import Modal from '../components/Modal'
import Spinner from '../components/Spinner'
import ErrorMessage from '../components/ErrorMessage'
import { useAuth } from '../hooks/useAuth'
import { fetchUsers, createUser, fetchExternalUsers } from '../services/users'
import { formatDate } from '../utils/dates'

export default function Team() {
  const { user } = useAuth()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [external, setExternal] = useState([])
  const [externalLoading, setExternalLoading] = useState(true)
  const [externalError, setExternalError] = useState('')

  const [addOpen, setAddOpen] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'member' })
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = () => {
    setLoading(true)
    fetchUsers()
      .then(setUsers)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false))
  }

  const loadExternal = () => {
    setExternalLoading(true)
    setExternalError('')
    fetchExternalUsers()
      .then(setExternal)
      .catch((err) => setExternalError(err.message))
      .finally(() => setExternalLoading(false))
  }

  useEffect(() => {
    load()
    loadExternal()
  }, [])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleAdd = async (e) => {
    e.preventDefault()
    setSaving(true)
    setFormError('')
    try {
      await createUser(form)
      setAddOpen(false)
      setForm({ name: '', email: '', password: '', role: 'member' })
      load()
    } catch (err) {
      setFormError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-bold">Team</h1>
        {user?.role === 'admin' && <Button onClick={() => setAddOpen(true)}>+ Add User</Button>}
      </div>

      <ErrorMessage error={error} onRetry={load} />

      {loading ? (
        <Spinner />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
          <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Email</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Role</th>
                <th className="px-4 py-3 text-left font-medium text-gray-500 dark:text-gray-400">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-300">{u.email}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                        u.role === 'admin'
                          ? 'bg-purple-100 text-purple-800 dark:bg-purple-900/40 dark:text-purple-300'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                      }`}
                    >
                      {u.role}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-500 dark:text-gray-400">{formatDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* pulled from randomuser.me through our backend */}
      <div className="mt-10">
        <h2 className="mb-1 font-semibold">External directory</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">
          Contractor contacts pulled from an external API (randomuser.me).
        </p>
        <ErrorMessage error={externalError} onRetry={loadExternal} />
        {externalLoading ? (
          <Spinner label="Fetching external users..." />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {external.map((person, i) => (
              <div
                key={i}
                className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900"
              >
                <img src={person.picture} alt="" className="h-10 w-10 rounded-full" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{person.name}</p>
                  <p className="truncate text-xs text-gray-500 dark:text-gray-400">{person.email}</p>
                  <p className="truncate text-xs text-gray-400">{person.location}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add User">
        <form onSubmit={handleAdd} className="space-y-4">
          <ErrorMessage error={formError} />
          <Input label="Name" value={form.name} onChange={set('name')} required />
          <Input label="Email" type="email" value={form.email} onChange={set('email')} required />
          <Input label="Password" type="password" value={form.password} onChange={set('password')} required />
          <Select
            label="Role"
            value={form.role}
            onChange={set('role')}
            options={[
              { value: 'member', label: 'Member' },
              { value: 'admin', label: 'Admin' },
            ]}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Adding...' : 'Add User'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
