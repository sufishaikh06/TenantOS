// client/src/pages/food/AddFoodItemForm.jsx
// Form to create a new restaurant / delivery item for the current tenant.
// POST /api/workspace/items saves it in the tenant's own database.
import { useState } from 'react';
import api from '../../api'; // adjust if your api.js exports differently

const INITIAL = {
  title: '',
  type: 'restaurant',
  status: 'pending',
  amount: '',
  slaMinutes: '',
  assignedTo: '',
};

const TYPES = ['restaurant', 'delivery', 'order'];
const STATUSES = ['pending', 'active', 'completed', 'delayed', 'cancelled'];

export default function AddFoodItemForm({ onCreated }) {
  const [form, setForm] = useState(INITIAL);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const validate = () => {
    if (!form.title.trim()) return 'Please enter a name.';
    if (form.amount !== '' && Number(form.amount) < 0) return 'Amount cannot be negative.';
    if (form.slaMinutes !== '' && Number(form.slaMinutes) < 0) return 'SLA minutes cannot be negative.';
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }

    const payload = {
      title: form.title.trim(),
      type: form.type,
      status: form.status,
      amount: Number(form.amount) || 0,
      slaMinutes: Number(form.slaMinutes) || 0,
      assignedTo: form.assignedTo.trim(),
    };

    try {
      setSaving(true);
      await api.post('/workspace/items', payload);
      setSuccess(`"${payload.title}" was added.`);
      setForm(INITIAL);
      if (onCreated) onCreated(); // lets the dashboard reload its live data
    } catch (err) {
      const status = err.response && err.response.status;
      if (status === 401) setError('Your session has expired. Please log in again.');
      else if (status === 403) setError('You are not allowed to add items.');
      else setError(err.response?.data?.message || 'Could not save the item.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="flex flex-col text-sm">
          Name
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            placeholder="e.g. Biryani House"
            className="mt-1 rounded border px-2 py-1"
          />
        </label>

        <label className="flex flex-col text-sm">
          Type
          <select name="type" value={form.type} onChange={handleChange} className="mt-1 rounded border px-2 py-1">
            {TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col text-sm">
          Status
          <select name="status" value={form.status} onChange={handleChange} className="mt-1 rounded border px-2 py-1">
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>

        <label className="flex flex-col text-sm">
          Amount
          <input
            name="amount"
            type="number"
            min="0"
            value={form.amount}
            onChange={handleChange}
            className="mt-1 rounded border px-2 py-1"
          />
        </label>

        <label className="flex flex-col text-sm">
          SLA (minutes)
          <input
            name="slaMinutes"
            type="number"
            min="0"
            value={form.slaMinutes}
            onChange={handleChange}
            className="mt-1 rounded border px-2 py-1"
          />
        </label>

        <label className="flex flex-col text-sm">
          Assigned to
          <input
            name="assignedTo"
            value={form.assignedTo}
            onChange={handleChange}
            className="mt-1 rounded border px-2 py-1"
          />
        </label>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-600">{success}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded bg-orange-500 px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {saving ? 'Saving...' : 'Add item'}
      </button>
    </form>
  );
}