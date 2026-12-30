import { useState } from 'react';
import { PRIORITY_LABELS, STATUS_LABELS, toOptions } from '../constants.jsx';

const EMPTY = { title: '', description: '', status: 'todo', priority: 'medium', dueDate: '' };

// Used for both adding (no task) and editing (existing task).
export default function TaskForm({ task, onSave, onCancel }) {
  const [form, setForm] = useState(() =>
    task
      ? {
          title: task.title,
          description: task.description,
          status: task.status,
          priority: task.priority,
          dueDate: task.dueDate.slice(0, 10),
        }
      : EMPTY
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onSave(form);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form className="card task-form" onSubmit={submit}>
      <h2>{task ? 'Edit task' : 'New task'}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <label>
        Title
        <input name="title" value={form.title} onChange={change} required maxLength={100} autoFocus />
      </label>
      <label>
        Description
        <textarea name="description" value={form.description} onChange={change} maxLength={1000} rows={3} />
      </label>
      <div className="row">
        <label>
          Status
          <select name="status" value={form.status} onChange={change}>{toOptions(STATUS_LABELS)}</select>
        </label>
        <label>
          Priority
          <select name="priority" value={form.priority} onChange={change}>{toOptions(PRIORITY_LABELS)}</select>
        </label>
        <label>
          Due date
          <input name="dueDate" type="date" value={form.dueDate} onChange={change} required />
        </label>
      </div>
      <div className="actions">
        <button disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="secondary" onClick={onCancel} disabled={busy}>Cancel</button>
      </div>
    </form>
  );
}
