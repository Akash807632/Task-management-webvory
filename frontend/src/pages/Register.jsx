import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Button from '../components/Button'
import Input from '../components/Input'
import ErrorMessage from '../components/ErrorMessage'
import { useAuth } from '../hooks/useAuth'
import { register } from '../services/auth'

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { setUser } = useAuth()
  const navigate = useNavigate()

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await register(form.name, form.email, form.password)
      setUser(user)
      navigate('/')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-lg border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <h1 className="mb-1 text-xl font-bold text-indigo-600 dark:text-indigo-400">TaskBoard</h1>
        <p className="mb-6 text-sm text-gray-500 dark:text-gray-400">Create your account</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <ErrorMessage error={error} />
          <Input label="Name" value={form.name} onChange={set('name')} required placeholder="Your name" />
          <Input
            label="Email"
            type="email"
            value={form.email}
            onChange={set('email')}
            required
            placeholder="you@company.com"
          />
          <Input
            label="Password"
            type="password"
            value={form.password}
            onChange={set('password')}
            required
            placeholder="At least 6 characters"
          />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Creating account...' : 'Create account'}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
          Already registered?{' '}
          <Link to="/login" className="font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
