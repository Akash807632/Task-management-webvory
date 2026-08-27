import { useEffect, useState } from 'react'
import Modal from './Modal'
import Button from './Button'
import Input from './Input'
import Select from './Select'
import Textarea from './Textarea'
import ErrorMessage from './ErrorMessage'
import { STATUSES, PRIORITIES } from '../utils/constants'
import { createTask, updateTask } from '../services/tasks'

const empty = {
  title: '',
  description: '',
  status: 'pending',
  priority: 'medium',
  assigned_to: '',
  due_date: '',
}

// shared create/edit form, pass a task to edit it
export default function TaskForm({ open, onClose, onSaved, users, task = null }) {
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setError('')
    setForm(
      task
        ? {
            title: task.title,
            description: task.description || '',
            status: task.status,
            priority: task.priority,
            assigned_to: task.assigned_to ?? '',
            due_date: task.due_date || '',
          }
        : empty
    )
  }, [open, task])

  const set = (field) => (e) => setForm({ ...form, [field]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('Title is required')
      return
    }
    setSaving(true)
    setError('')
    const payload = {
      ...form,
      title: form.title.trim(),
      assigned_to: form.assigned_to ? Number(form.assigned_to) : null,
      due_date: form.due_date || null,
    }
    try {
      const saved = task ? await updateTask(task.id, payload) : await createTask(payload)
      onSaved(saved)
      onClose()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={task ? 'Edit Task' : 'New Task'} wide>
      <form onSubmit={handleSubmit} className="space-y-4">
        <ErrorMessage error={error} />
        <Input label="Title" value={form.title} onChange={set('title')} placeholder="What needs doing?" />
        <Textarea
          label="Description"
          value={form.description}
          onChange={set('description')}
          placeholder="Add more detail (optional)"
        />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select label="Status" value={form.status} onChange={set('status')} options={STATUSES} />
          <Select label="Priority" value={form.priority} onChange={set('priority')} options={PRIORITIES} />
          <Select
            label="Assignee"
            value={form.assigned_to}
            onChange={set('assigned_to')}
            placeholder="Unassigned"
            options={users.map((u) => ({ value: u.id, label: u.name }))}
          />
          <Input label="Due date" type="date" value={form.due_date} onChange={set('due_date')} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving...' : task ? 'Save Changes' : 'Create Task'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
