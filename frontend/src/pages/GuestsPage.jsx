import { useState } from 'react';
import { Plus, Search, Users, Edit2 } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { LoadingSpinner } from '../components/ui/Loading';

const EMPTY_FORM = { firstName: '', lastName: '', email: '', phone: '', idNumber: '' };

function GuestForm({ initial, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.firstName.trim()) e.firstName = 'Required';
    if (!form.lastName.trim()) e.lastName = 'Required';
    if (!form.email.trim()) e.email = 'Required';
    else if (!/\S+@\S+\.\S+/.test(form.email)) e.email = 'Invalid email';
    if (!form.phone.trim()) e.phone = 'Required';
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSubmit(form);
  };

  const field = (key, label, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input
        type={type}
        className="input-field"
        placeholder={placeholder}
        value={form[key]}
        onChange={e => set(key, e.target.value)}
      />
      {errors[key] && <p className="text-xs text-red-500 mt-1">{errors[key]}</p>}
    </div>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {field('firstName', 'First Name *', 'text', 'John')}
        {field('lastName', 'Last Name *', 'text', 'Smith')}
        {field('email', 'Email *', 'email', 'john@example.com')}
        {field('phone', 'Phone *', 'tel', '+1-555-0100')}
        {field('idNumber', 'ID / Passport Number', 'text', 'PP-US-12345')}
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <LoadingSpinner size="sm" /> : initial ? 'Save Changes' : 'Add Guest'}
        </button>
      </div>
    </form>
  );
}

function Avatar({ name }) {
  const initials = name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
  const colors = ['bg-primary-100 text-primary-700', 'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700', 'bg-purple-100 text-purple-700'];
  const color = colors[name.charCodeAt(0) % colors.length];
  return (
    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold ${color}`}>
      {initials}
    </div>
  );
}

export default function GuestsPage() {
  const { data: guests, loading, error, refetch } = useApi('/guests');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const filtered = (guests || []).filter(g => {
    const q = search.toLowerCase();
    return !q || `${g.firstName} ${g.lastName} ${g.email}`.toLowerCase().includes(q);
  });

  const handleCreate = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/guests', data);
      toast('Guest added successfully');
      refetch();
      setShowCreate(false);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdate = async (data) => {
    setSubmitting(true);
    try {
      await api.put(`/guests/${editing.id}`, data);
      toast('Guest updated');
      refetch();
      setEditing(null);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Guests</h1>
          <p className="text-sm text-gray-500 mt-1">{(guests || []).length} registered</p>
        </div>
        <button className="btn-primary gap-2" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" />
          Add Guest
        </button>
      </div>

      <div className="relative max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          className="input-field pl-9"
          placeholder="Search by name or email…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No guests found"
          description="Add your first guest to get started."
          action={
            <button className="btn-primary gap-2" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4" /> Add Guest
            </button>
          }
        />
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Guest</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">ID / Passport</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Since</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(g => (
                  <tr key={g.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={`${g.firstName} ${g.lastName}`} />
                        <div>
                          <p className="text-sm font-medium text-gray-900">{g.firstName} {g.lastName}</p>
                          <p className="text-xs text-gray-400">#{g.id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <p>{g.email}</p>
                      <p className="text-gray-400">{g.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">{g.idNumber || '—'}</td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {new Date(g.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setEditing(g)}
                        className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add New Guest" size="md">
        <GuestForm onSubmit={handleCreate} onCancel={() => setShowCreate(false)} loading={submitting} />
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit Guest" size="md">
        {editing && (
          <GuestForm
            initial={editing}
            onSubmit={handleUpdate}
            onCancel={() => setEditing(null)}
            loading={submitting}
          />
        )}
      </Modal>
    </div>
  );
}
