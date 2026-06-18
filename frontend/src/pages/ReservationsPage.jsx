import { useState, useEffect } from 'react';
import { Plus, Search, LogIn, LogOut, Trash2, Edit2, CalendarDays } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { LoadingSpinner } from '../components/ui/Loading';

const STATUS_LABELS = {
  confirmed: 'Confirmed', checked_in: 'Checked In',
  checked_out: 'Checked Out', cancelled: 'Cancelled',
};

function nights(checkIn, checkOut) {
  return Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000));
}

const EMPTY_FORM = {
  guestId: '', roomId: '', checkInDate: '', checkOutDate: '',
  adults: 1, children: 0, notes: '',
};

function ReservationForm({ guests, rooms, initial, onSubmit, onCancel, loading }) {
  const [form, setForm] = useState(initial || EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.guestId) e.guestId = 'Select a guest';
    if (!form.roomId) e.roomId = 'Select a room';
    if (!form.checkInDate) e.checkInDate = 'Required';
    if (!form.checkOutDate) e.checkOutDate = 'Required';
    if (form.checkInDate && form.checkOutDate && form.checkInDate >= form.checkOutDate)
      e.checkOutDate = 'Must be after check-in';
    return e;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const e2 = validate();
    if (Object.keys(e2).length) { setErrors(e2); return; }
    onSubmit({
      ...form,
      guestId: Number(form.guestId),
      roomId: Number(form.roomId),
      adults: Number(form.adults),
      children: Number(form.children),
    });
  };

  const availableRooms = rooms.filter(r => r.status === 'available' || (initial && r.id === Number(initial.roomId)));

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Guest *</label>
          <select
            className="input-field"
            value={form.guestId}
            onChange={e => set('guestId', e.target.value)}
          >
            <option value="">Select guest…</option>
            {guests.map(g => (
              <option key={g.id} value={g.id}>{g.firstName} {g.lastName}</option>
            ))}
          </select>
          {errors.guestId && <p className="text-xs text-red-500 mt-1">{errors.guestId}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Room *</label>
          <select
            className="input-field"
            value={form.roomId}
            onChange={e => set('roomId', e.target.value)}
          >
            <option value="">Select room…</option>
            {availableRooms.map(r => (
              <option key={r.id} value={r.id}>
                {r.number} — {r.type} (${r.ratePerNight}/night)
              </option>
            ))}
          </select>
          {errors.roomId && <p className="text-xs text-red-500 mt-1">{errors.roomId}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Check-In Date *</label>
          <input
            type="date" className="input-field" value={form.checkInDate}
            onChange={e => set('checkInDate', e.target.value)}
          />
          {errors.checkInDate && <p className="text-xs text-red-500 mt-1">{errors.checkInDate}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Check-Out Date *</label>
          <input
            type="date" className="input-field" value={form.checkOutDate}
            onChange={e => set('checkOutDate', e.target.value)}
          />
          {errors.checkOutDate && <p className="text-xs text-red-500 mt-1">{errors.checkOutDate}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Adults</label>
          <input
            type="number" min="1" max="10" className="input-field" value={form.adults}
            onChange={e => set('adults', e.target.value)}
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Children</label>
          <input
            type="number" min="0" max="10" className="input-field" value={form.children}
            onChange={e => set('children', e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
        <textarea
          className="input-field" rows="2" placeholder="Special requests…"
          value={form.notes} onChange={e => set('notes', e.target.value)}
        />
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <LoadingSpinner size="sm" /> : initial ? 'Save Changes' : 'Create Reservation'}
        </button>
      </div>
    </form>
  );
}

export default function ReservationsPage() {
  const { data: reservations, loading, error, refetch } = useApi('/reservations');
  const { data: guests } = useApi('/guests');
  const { data: rooms } = useApi('/rooms');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const filtered = (reservations || []).filter(r => {
    const q = search.toLowerCase();
    const matchSearch = !q || `${r.firstName} ${r.lastName} ${r.roomNumber}`.toLowerCase().includes(q);
    const matchFilter = filter === 'all' || r.status === filter;
    return matchSearch && matchFilter;
  });

  const handleCreate = async (data) => {
    setSubmitting(true);
    try {
      await api.post('/reservations', data);
      toast('Reservation created');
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
      await api.put(`/reservations/${editing.id}`, data);
      toast('Reservation updated');
      refetch();
      setEditing(null);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Cancel this reservation?')) return;
    try {
      await api.delete(`/reservations/${id}`);
      toast('Reservation cancelled');
      refetch();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleCheckIn = async (id) => {
    try {
      await api.post(`/reservations/${id}/checkin`);
      toast('Guest checked in successfully');
      refetch();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handleCheckOut = async (id) => {
    try {
      await api.post(`/reservations/${id}/checkout`);
      toast('Guest checked out — room set to cleaning');
      refetch();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const getEditInitial = (r) => ({
    guestId: r.guestId, roomId: r.roomId,
    checkInDate: r.checkInDate, checkOutDate: r.checkOutDate,
    adults: r.adults, children: r.children, notes: r.notes || '',
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reservations</h1>
          <p className="text-sm text-gray-500 mt-1">{(reservations || []).length} total</p>
        </div>
        <button className="btn-primary gap-2" onClick={() => setShowCreate(true)}>
          <Plus className="w-4 h-4" />
          New Reservation
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            className="input-field pl-9"
            placeholder="Search guest or room…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {['all', 'confirmed', 'checked_in', 'checked_out', 'cancelled'].map(s => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                filter === s
                  ? 'bg-primary-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {s === 'all' ? 'All' : STATUS_LABELS[s]}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="No reservations found"
          description="Try a different search or create a new reservation."
          action={
            <button className="btn-primary gap-2" onClick={() => setShowCreate(true)}>
              <Plus className="w-4 h-4" /> New Reservation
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
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Room</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Dates</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Nights</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-gray-900">{r.firstName} {r.lastName}</p>
                      <p className="text-xs text-gray-400">{r.adults}A {r.children}C</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      <span className="font-medium">{r.roomNumber}</span>
                      <span className="text-gray-400 ml-1 capitalize">({r.roomType})</span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600">
                      <p>{r.checkInDate}</p>
                      <p className="text-gray-400">→ {r.checkOutDate}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {nights(r.checkInDate, r.checkOutDate)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge label={STATUS_LABELS[r.status]} variant={r.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        {r.status === 'confirmed' && (
                          <button
                            onClick={() => handleCheckIn(r.id)}
                            title="Check In"
                            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors"
                          >
                            <LogIn className="w-4 h-4" />
                          </button>
                        )}
                        {r.status === 'checked_in' && (
                          <button
                            onClick={() => handleCheckOut(r.id)}
                            title="Check Out"
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                          >
                            <LogOut className="w-4 h-4" />
                          </button>
                        )}
                        {(r.status === 'confirmed' || r.status === 'checked_in') && (
                          <button
                            onClick={() => setEditing({ ...r, ...getEditInitial(r) })}
                            title="Edit"
                            className="p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        {r.status === 'confirmed' && (
                          <button
                            onClick={() => handleDelete(r.id)}
                            title="Cancel"
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Reservation" size="lg">
        {guests && rooms && (
          <ReservationForm
            guests={guests}
            rooms={rooms}
            onSubmit={handleCreate}
            onCancel={() => setShowCreate(false)}
            loading={submitting}
          />
        )}
      </Modal>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit Reservation" size="lg">
        {editing && guests && rooms && (
          <ReservationForm
            guests={guests}
            rooms={rooms}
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
