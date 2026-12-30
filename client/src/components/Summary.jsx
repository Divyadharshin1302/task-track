import { STATUS_LABELS } from '../constants.jsx';

export default function Summary({ stats }) {
  const items = [
    ['total', 'Total', stats?.total],
    ...Object.entries(STATUS_LABELS).map(([key, label]) => [key, label, stats?.byStatus[key]]),
  ];
  return (
    <section className="summary" aria-label="Task summary">
      {items.map(([key, label, count]) => (
        <div className={`card stat-${key}`} key={key}>
          <strong>{count ?? '–'}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}
