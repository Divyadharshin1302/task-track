import { PRIORITY_LABELS, STATUS_LABELS } from '../constants.jsx';

// Due dates are stored as UTC midnight, so format in UTC to avoid shifting a day.
const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

export default function TaskList({ tasks, onEdit, onDelete }) {
  return (
    <ul className="tasks">
      {tasks.map((task) => (
        <li className={`card priority-${task.priority}`} key={task._id}>
          <div className="task-body">
            <h3>{task.title}</h3>
            {task.description && <p>{task.description}</p>}
            <p className="meta">
              <span className={`badge ${task.status}`}>{STATUS_LABELS[task.status]}</span>
              <span className={`badge ${task.priority}`}>{PRIORITY_LABELS[task.priority]} priority</span>
              <span>Due {formatDate(task.dueDate)}</span>
            </p>
          </div>
          <div className="actions">
            <button className="secondary" onClick={() => onEdit(task)}>Edit</button>
            <button className="danger" onClick={() => onDelete(task)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
