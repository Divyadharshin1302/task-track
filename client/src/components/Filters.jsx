import { PRIORITY_LABELS, STATUS_LABELS, toOptions } from '../constants.jsx';

export default function Filters({ search, onSearch, filters, onChange }) {
  const change = (e) => onChange({ [e.target.name]: e.target.value });
  return (
    <section className="filters">
      <input
        type="search"
        placeholder="Search by title"
        aria-label="Search by title"
        maxLength={100}
        value={search}
        onChange={(e) => onSearch(e.target.value)}
      />
      <select name="status" aria-label="Status" value={filters.status} onChange={change}>
        <option value="">All statuses</option>
        {toOptions(STATUS_LABELS)}
      </select>
      <select name="priority" aria-label="Priority" value={filters.priority} onChange={change}>
        <option value="">All priorities</option>
        {toOptions(PRIORITY_LABELS)}
      </select>
      <select name="sort" aria-label="Sort by due date" value={filters.sort} onChange={change}>
        <option value="asc">Due date: earliest</option>
        <option value="desc">Due date: latest</option>
      </select>
    </section>
  );
}
