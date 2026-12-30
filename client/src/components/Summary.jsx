import { STATUS_LABELS } from '../constants.jsx';

export default function Summary({ stats }) {
  const items = [
    ['Total', stats?.total],
    ...Object.entries(STATUS_LABELS).map(([key, label]) => [label, stats?.byStatus[key]]),
  ];
  return (
    <section className="summary" aria-label="Task summary">
      {items.map(([label, count]) => (
        <div className="card" key={label}>
          <strong>{count ?? '–'}</strong>
          <span>{label}</span>
        </div>
      ))}
    </section>
  );
}
