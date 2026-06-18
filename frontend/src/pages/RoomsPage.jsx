import { useState } from 'react';
import { BedDouble, Wrench, Sparkles, CheckCircle } from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import Badge, { StatusDot } from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useToast } from '../components/ui/Toast';
import { LoadingSpinner } from '../components/ui/Loading';

const STATUS_OPTIONS = [
  { value: 'available',   label: 'Available',    icon: CheckCircle, color: 'text-emerald-500' },
  { value: 'occupied',    label: 'Occupied',     icon: BedDouble,   color: 'text-blue-500' },
  { value: 'cleaning',    label: 'Cleaning',     icon: Sparkles,    color: 'text-amber-500' },
  { value: 'maintenance', label: 'Maintenance',  icon: Wrench,      color: 'text-red-500' },
];

const TYPE_LABELS = { single: 'Single', double: 'Double', deluxe: 'Deluxe', suite: 'Suite' };

const ROOM_COLORS = {
  available:   'bg-emerald-50 border-emerald-200 hover:border-emerald-400',
  occupied:    'bg-blue-50 border-blue-200 hover:border-blue-400',
  cleaning:    'bg-amber-50 border-amber-200 hover:border-amber-400',
  maintenance: 'bg-red-50 border-red-200 hover:border-red-400',
};

function RoomCard({ room, onSelect }) {
  return (
    <button
      onClick={() => onSelect(room)}
      className={`border-2 rounded-xl p-4 text-left transition-all duration-150 cursor-pointer ${ROOM_COLORS[room.status]}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-lg font-bold text-gray-900">{room.number}</span>
        <StatusDot status={room.status} />
      </div>
      <p className="text-xs font-medium text-gray-600">{TYPE_LABELS[room.type]}</p>
      <p className="text-xs text-gray-500 mt-1">${room.ratePerNight}/night</p>
      <div className="mt-2">
        <Badge label={room.status.charAt(0).toUpperCase() + room.status.slice(1).replace('_', ' ')} variant={room.status} />
      </div>
    </button>
  );
}

export default function RoomsPage() {
  const { data: rooms, loading, error, refetch } = useApi('/rooms');
  const [selected, setSelected] = useState(null);
  const [updating, setUpdating] = useState(false);
  const toast = useToast();

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const floors = [...new Set(rooms.map(r => r.floor))].sort();
  const summary = STATUS_OPTIONS.map(s => ({
    ...s,
    count: rooms.filter(r => r.status === s.value).length,
  }));

  const handleStatusUpdate = async (newStatus) => {
    setUpdating(true);
    try {
      await api.patch(`/rooms/${selected.id}/status`, { status: newStatus });
      toast('Room status updated successfully');
      refetch();
      setSelected(null);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Room Grid</h1>
        <p className="text-sm text-gray-500 mt-1">Click a room to update its status</p>
      </div>

      {/* Legend / summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {summary.map(({ value, label, icon: Icon, color, count }) => (
          <div key={value} className="card card-body flex items-center gap-3 py-4">
            <Icon className={`w-5 h-5 ${color}`} />
            <div>
              <p className="text-xl font-bold text-gray-900">{count}</p>
              <p className="text-xs text-gray-500">{label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Floor grid */}
      {floors.map(floor => (
        <div key={floor}>
          <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">
            Floor {floor}
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {rooms.filter(r => r.floor === floor).map(room => (
              <RoomCard key={room.id} room={room} onSelect={setSelected} />
            ))}
          </div>
        </div>
      ))}

      {/* Status update modal */}
      <Modal
        open={!!selected}
        onClose={() => !updating && setSelected(null)}
        title={`Room ${selected?.number}`}
        size="sm"
      >
        {selected && (
          <div className="space-y-4">
            <div className="card card-body py-4 bg-gray-50">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-500">Type</p>
                  <p className="font-medium text-gray-900">{TYPE_LABELS[selected.type]}</p>
                </div>
                <div>
                  <p className="text-gray-500">Floor</p>
                  <p className="font-medium text-gray-900">{selected.floor}</p>
                </div>
                <div>
                  <p className="text-gray-500">Rate</p>
                  <p className="font-medium text-gray-900">${selected.ratePerNight}/night</p>
                </div>
                <div>
                  <p className="text-gray-500">Current Status</p>
                  <Badge label={selected.status} variant={selected.status} />
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-700 mb-3">Change Status</p>
              <div className="grid grid-cols-2 gap-2">
                {STATUS_OPTIONS.map(({ value, label, icon: Icon, color }) => (
                  <button
                    key={value}
                    disabled={updating || selected.status === value}
                    onClick={() => handleStatusUpdate(value)}
                    className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all duration-150 ${
                      selected.status === value
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-gray-200 hover:border-gray-300 text-gray-700 hover:bg-gray-50'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {updating ? <LoadingSpinner size="sm" /> : <Icon className={`w-4 h-4 ${color}`} />}
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
