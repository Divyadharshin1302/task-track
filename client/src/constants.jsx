export const STATUS_LABELS = { todo: 'To do', 'in-progress': 'In progress', done: 'Done' };
export const PRIORITY_LABELS = { low: 'Low', medium: 'Medium', high: 'High' };

export const toOptions = (labels) =>
  Object.entries(labels).map(([value, label]) => (
    <option key={value} value={value}>{label}</option>
  ));
