import { useState } from 'react';
import { Receipt, Plus, Printer, Trash2, Search } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { api } from '../lib/api';
import { LoadingPage, LoadingSpinner } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';

const STATUS_LABELS = {
  confirmed: 'Confirmed', checked_in: 'Checked In',
  checked_out: 'Checked Out', cancelled: 'Cancelled',
};

const CHARGE_TYPES = ['food', 'laundry', 'minibar', 'other'];

function nights(checkIn, checkOut) {
  return Math.max(1, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000));
}

function AddChargeForm({ onSubmit, onCancel, loading }) {
  const [form, setForm] = useState({ description: '', amount: '', type: 'food' });
  const [errors, setErrors] = useState({});

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.description.trim()) errs.description = 'Required';
    if (!form.amount || isNaN(form.amount) || Number(form.amount) <= 0) errs.amount = 'Must be a positive number';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSubmit({ ...form, amount: Number(form.amount) });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
        <input
          className="input-field"
          placeholder="e.g. Room service – dinner"
          value={form.description}
          onChange={e => set('description', e.target.value)}
        />
        {errors.description && <p className="text-xs text-red-500 mt-1">{errors.description}</p>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($) *</label>
          <input
            type="number" min="0.01" step="0.01" className="input-field"
            placeholder="0.00"
            value={form.amount}
            onChange={e => set('amount', e.target.value)}
          />
          {errors.amount && <p className="text-xs text-red-500 mt-1">{errors.amount}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
          <select className="input-field" value={form.type} onChange={e => set('type', e.target.value)}>
            {CHARGE_TYPES.map(t => (
              <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={loading}>Cancel</button>
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? <LoadingSpinner size="sm" /> : 'Add Charge'}
        </button>
      </div>
    </form>
  );
}

function FolioView({ reservationId, onChargeAdded }) {
  const { data, loading, error, refetch } = useApi(`/billing/${reservationId}`);
  const [showAdd, setShowAdd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const toast = useToast();

  const handleAddCharge = async (charge) => {
    setSubmitting(true);
    try {
      await api.post(`/billing/${reservationId}/charges`, charge);
      toast('Charge added');
      refetch();
      setShowAdd(false);
      onChargeAdded && onChargeAdded();
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCharge = async (chargeId) => {
    if (!confirm('Remove this charge?')) return;
    try {
      await api.delete(`/billing/${reservationId}/charges/${chargeId}`);
      toast('Charge removed');
      refetch();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const handlePrint = () => {
    if (!data) return;
    const r = data.reservation;
    const lineItems = data.charges.map(c =>
      `<tr><td>${c.description}</td><td>${c.type}</td><td style="text-align:right">$${c.amount.toFixed(2)}</td></tr>`
    ).join('');
    const html = `<!DOCTYPE html>
<html><head><title>Folio – ${r.firstName} ${r.lastName}</title>
<style>body{font-family:sans-serif;max-width:600px;margin:40px auto;color:#111}
h1{font-size:22px}table{width:100%;border-collapse:collapse;margin-top:16px}
th,td{padding:8px 12px;border-bottom:1px solid #e5e7eb;font-size:14px}
th{background:#f9fafb;text-align:left}.total{font-weight:bold;font-size:16px}
</style></head><body>
<h1>Hotel Folio — ${r.firstName} ${r.lastName}</h1>
<p>Room ${r.roomNumber} (${r.roomType}) · ${r.checkInDate} → ${r.checkOutDate} · ${data.nights} nights</p>
<table><thead><tr><th>Description</th><th>Type</th><th style="text-align:right">Amount</th></tr></thead>
<tbody>${lineItems}</tbody>
<tfoot><tr class="total"><td colspan="2">Total</td><td style="text-align:right">$${data.total.toFixed(2)}</td></tr></tfoot>
</table></body></html>`;
    const w = window.open('', '_blank');
    w.document.write(html);
    w.document.close();
    w.print();
  };

  if (loading) return <div className="py-8 flex justify-center"><LoadingSpinner /></div>;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const { reservation: r, charges, total, nights: n } = data;

  const TYPE_BADGE = { room: 'default', food: 'success', laundry: 'primary', minibar: 'warning', other: 'danger' };

  return (
    <div className="space-y-6">
      {/* Reservation summary */}
      <div className="card card-body bg-gray-50 py-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Guest</p>
            <p className="font-semibold text-gray-900">{r.firstName} {r.lastName}</p>
          </div>
          <div>
            <p className="text-gray-500">Room</p>
            <p className="font-semibold text-gray-900">{r.roomNumber} <span className="text-gray-400 capitalize font-normal">({r.roomType})</span></p>
          </div>
          <div>
            <p className="text-gray-500">Stay</p>
            <p className="font-semibold text-gray-900">{r.checkInDate} → {r.checkOutDate}</p>
            <p className="text-gray-400">{n} night{n !== 1 ? 's' : ''} × ${r.ratePerNight}/night</p>
          </div>
          <div>
            <p className="text-gray-500">Status</p>
            <Badge label={STATUS_LABELS[r.status]} variant={r.status} />
          </div>
        </div>
      </div>

      {/* Charges table */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900">Charges ({charges.length})</h3>
          <div className="flex gap-2">
            <button className="btn-secondary gap-1.5 text-xs py-1.5 px-3" onClick={handlePrint}>
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            {r.status !== 'checked_out' && r.status !== 'cancelled' && (
              <button className="btn-primary gap-1.5 text-xs py-1.5 px-3" onClick={() => setShowAdd(true)}>
                <Plus className="w-3.5 h-3.5" /> Add Charge
              </button>
            )}
          </div>
        </div>

        {charges.length === 0 ? (
          <div className="card py-8 text-center text-sm text-gray-400">No charges recorded yet</div>
        ) : (
          <div className="card overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Description</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase text-right">Amount</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {charges.map(c => (
                  <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-900">{c.description}</td>
                    <td className="px-4 py-3">
                      <Badge label={c.type} variant={TYPE_BADGE[c.type] || 'default'} />
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                      ${c.amount.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {r.status !== 'checked_out' && (
                        <button
                          onClick={() => handleDeleteCharge(c.id)}
                          className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-200 bg-gray-50">
                  <td colSpan="2" className="px-4 py-4 text-sm font-bold text-gray-900">Total</td>
                  <td className="px-4 py-4 text-right text-lg font-bold text-primary-600">${total.toFixed(2)}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <Modal open={showAdd} onClose={() => setShowAdd(false)} title="Add Charge" size="sm">
        <AddChargeForm
          onSubmit={handleAddCharge}
          onCancel={() => setShowAdd(false)}
          loading={submitting}
        />
      </Modal>
    </div>
  );
}

export default function BillingPage() {
  const { data: reservations, loading, error, refetch } = useApi('/reservations');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState(null);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const billable = (reservations || []).filter(r =>
    r.status === 'checked_in' || r.status === 'checked_out'
  );

  const filtered = billable.filter(r => {
    const q = search.toLowerCase();
    return !q || `${r.firstName} ${r.lastName} ${r.roomNumber}`.toLowerCase().includes(q);
  });

  const selectedRes = filtered.find(r => r.id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing & Folio</h1>
        <p className="text-sm text-gray-500 mt-1">Select a reservation to view or manage charges</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sidebar: reservation list */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              className="input-field pl-9"
              placeholder="Search…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {filtered.length === 0 ? (
            <div className="card py-8 text-center text-sm text-gray-400">No active reservations</div>
          ) : (
            <div className="space-y-2">
              {filtered.map(r => (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={`w-full text-left card px-4 py-3 transition-all duration-150 ${
                    selectedId === r.id
                      ? 'border-primary-400 ring-2 ring-primary-100'
                      : 'hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-gray-900">{r.firstName} {r.lastName}</p>
                    <Badge label={STATUS_LABELS[r.status]} variant={r.status} />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Room {r.roomNumber} · {r.checkInDate} – {r.checkOutDate}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Main: folio */}
        <div className="lg:col-span-2">
          {!selectedId ? (
            <EmptyState
              icon={Receipt}
              title="Select a reservation"
              description="Choose a checked-in or checked-out reservation from the list to view its folio."
            />
          ) : (
            <FolioView
              key={selectedId}
              reservationId={selectedId}
              onChargeAdded={refetch}
            />
          )}
        </div>
      </div>
    </div>
  );
}
