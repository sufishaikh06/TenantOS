// client/src/pages/food/StatusToggle.jsx
// Lets an Admin change an item's status. Managers only see a read-only badge.
import { useState } from 'react';
import api from '../../api'; // same import as useFoodData.js
import { isAdmin } from './useRole';


const STATUSES = ['new', 'preparing', 'ready', 'delayed', 'completed', 'cancelled'];
export default function StatusToggle({ id, status, onChanged, canEdit }) {
}

export default function StatusToggle({ id, status, onChanged }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Managers get a plain label, no control.
  if (!isAdmin()) {
    return <span className="text-sm capitalize text-[#4D79A8]">{status}</span>;
  }
    const allowed = canEdit !== undefined ? canEdit : isAdmin();
  if (!allowed) {}

  const handleChange = async (e) => {
    const next = e.target.value;
    if (next === status) return;
    setError('');
    try {
      setSaving(true);
      await api.patch(`/workspace/items/${id}`, { status: next });
      if (onChanged) onChanged(); // reload live data
    } catch (err) {
      const code = err.response && err.response.status;
      if (code === 403) setError('Only an admin can change status.');
      else if (code === 401) setError('Session expired. Log in again.');
      else setError(err.response?.data?.message || 'Could not update status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-end">
      <select
        value={status}
        onChange={handleChange}
        disabled={saving}
        aria-label="Change status"
        className="rounded-md border border-[#9FC0E3] bg-white px-2 py-1 text-sm capitalize text-[#223A5E] disabled:opacity-60"
      >
        {STATUSES.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {error && <span className="mt-1 text-xs text-[#991B1B]">{error}</span>}
    </div>
  );
}
