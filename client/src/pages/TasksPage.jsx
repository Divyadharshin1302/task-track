import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import Filters from '../components/Filters.jsx';
import Summary from '../components/Summary.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskList from '../components/TaskList.jsx';

const PAGE_SIZE = 5;

export default function TasksPage() {
  const { user, logout } = useAuth();
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState({ search: '', status: '', priority: '', sort: 'asc', page: 1 });
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // null = closed, {} = new, task = edit
  const [version, setVersion] = useState(0); // bumped to reload after a change

  // Any change to search or filters goes back to page 1
  const updateFilters = (changes) => setQuery((q) => ({ ...q, ...changes, page: 1 }));
  const reload = () => setVersion((v) => v + 1);

  // Wait until the user stops typing before searching
  useEffect(() => {
    const term = search.trim();
    if (term === query.search) return;
    const timer = setTimeout(() => updateFilters({ search: term }), 300);
    return () => clearTimeout(timer);
  }, [search, query.search]);

  useEffect(() => {
    // Abort the old request so a slow response cannot overwrite a newer one
    const controller = new AbortController();
    const { signal } = controller;
    const params = new URLSearchParams({ limit: PAGE_SIZE });
    for (const [key, value] of Object.entries(query)) {
      if (value) params.set(key, value);
    }

    setLoading(true);
    setError('');
    Promise.all([api(`/tasks?${params}`, { signal }), api('/tasks/stats', { signal })])
      .then(([list, counts]) => {
        // e.g. the last task on the last page was deleted
        if (list.tasks.length === 0 && list.page > 1) {
          setQuery((q) => ({ ...q, page: Math.max(1, list.totalPages) }));
          return;
        }
        setData(list);
        setStats(counts);
        setLoading(false);
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setLoading(false);
      });

    return () => controller.abort();
  }, [query, version]);

  async function save(form) {
    if (editing._id) await api(`/tasks/${editing._id}`, { method: 'PATCH', body: form });
    else await api('/tasks', { method: 'POST', body: form });
    setEditing(null);
    reload();
  }

  async function remove(task) {
    if (!window.confirm(`Delete "${task.title}"?`)) return;
    try {
      await api(`/tasks/${task._id}`, { method: 'DELETE' });
      if (editing?._id === task._id) setEditing(null);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  const filtered = query.search || query.status || query.priority;

  return (
    <main className="page">
      <header>
        <h1>Task Tracker</h1>
        <div className="actions">
          <span>{user.name}</span>
          <button className="secondary" onClick={logout}>Log out</button>
        </div>
      </header>

      <Summary stats={stats} />

      {editing ? (
        <TaskForm
          key={editing._id || 'new'}
          task={editing._id ? editing : null}
          onSave={save}
          onCancel={() => setEditing(null)}
        />
      ) : (
        <button onClick={() => setEditing({})}>+ Add task</button>
      )}

      <Filters search={search} onSearch={setSearch} filters={query} onChange={updateFilters} />

      {error && (
        <p className="error" role="alert">
          {error} <button className="secondary" onClick={reload}>Retry</button>
        </p>
      )}
      {loading && <p className="center" role="status">Loading tasks…</p>}

      {!loading && !error && data && (
        data.tasks.length === 0 ? (
          <p className="center">{filtered ? 'No tasks match your filters.' : 'No tasks yet. Add your first one.'}</p>
        ) : (
          <>
            <TaskList tasks={data.tasks} onEdit={setEditing} onDelete={remove} />
            <nav className="pagination" aria-label="Pagination">
              <button
                className="secondary"
                disabled={data.page <= 1}
                onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
              >
                Previous
              </button>
              <span>Page {data.page} of {data.totalPages}</span>
              <button
                className="secondary"
                disabled={data.page >= data.totalPages}
                onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
              >
                Next
              </button>
            </nav>
          </>
        )
      )}
    </main>
  );
}
