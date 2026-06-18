import { useNavigate } from 'react-router-dom';
import {
  TrendingUp, BedDouble, LogIn, LogOut, DollarSign,
  CalendarCheck, CalendarX, Layers, RefreshCw
} from 'lucide-react';
import { useApi } from '../hooks/useApi';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import Badge from '../components/ui/Badge';

function StatCard({ label, value, sub, icon: Icon, color = 'primary' }) {
  const colors = {
    primary:  'bg-primary-50 text-primary-600',
    emerald:  'bg-emerald-50 text-emerald-600',
    amber:    'bg-amber-50 text-amber-600',
    red:      'bg-red-50 text-red-600',
    blue:     'bg-blue-50 text-blue-600',
  };
  return (
    <div className="card card-body flex items-start gap-4">
      <div className={`p-3 rounded-xl ${colors[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div>
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </div>
    </div>
  );
}

function GuestRow({ r, type }) {
  const navigate = useNavigate();
  return (
    <tr
      className="hover:bg-gray-50 cursor-pointer transition-colors"
      onClick={() => navigate('/reservations')}
    >
      <td className="px-4 py-3 text-sm font-medium text-gray-900">
        {r.firstName} {r.lastName}
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">
        Room {r.roomNumber} <span className="text-gray-400 capitalize">({r.roomType})</span>
      </td>
      <td className="px-4 py-3 text-sm text-gray-600">{r.adults + (r.children || 0)} guest(s)</td>
      <td className="px-4 py-3">
        <Badge
          label={type === 'arrival' ? 'Arriving' : 'Departing'}
          variant={type === 'arrival' ? 'confirmed' : 'checked_out'}
        />
      </td>
    </tr>
  );
}

export default function DashboardPage() {
  const { data, loading, error, refetch } = useApi('/dashboard/summary');
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;

  const d = data;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Front Desk</h1>
          <p className="text-sm text-gray-500 mt-1">{today}</p>
        </div>
        <button onClick={refetch} className="btn-secondary gap-2">
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        <StatCard
          label="Occupancy Rate"
          value={`${d.occupancyRate}%`}
          sub={`${d.occupiedRooms} of ${d.totalRooms} rooms`}
          icon={TrendingUp}
          color="primary"
        />
        <StatCard
          label="Available Rooms"
          value={d.availableRooms}
          sub={`${d.cleaningRooms} cleaning · ${d.maintenanceRooms} maintenance`}
          icon={BedDouble}
          color="emerald"
        />
        <StatCard
          label="Today's Arrivals"
          value={d.arrivalsToday.length}
          sub={`${d.checkedInToday} checked in so far`}
          icon={LogIn}
          color="blue"
        />
        <StatCard
          label="Today's Departures"
          value={d.departuresToday.length}
          sub={`${d.checkedOutToday} checked out so far`}
          icon={LogOut}
          color="amber"
        />
        <StatCard
          label="Revenue Today"
          value={`$${d.revenueToday.toFixed(2)}`}
          icon={DollarSign}
          color="emerald"
        />
        <StatCard
          label="Revenue This Week"
          value={`$${d.revenueWeek.toFixed(2)}`}
          icon={DollarSign}
          color="primary"
        />
        <StatCard
          label="Revenue This Month"
          value={`$${d.revenueMonth.toFixed(2)}`}
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          label="Total Rooms"
          value={d.totalRooms}
          sub={`Occupied: ${d.occupiedRooms}`}
          icon={Layers}
          color="red"
        />
      </div>

      {/* Today's arrivals */}
      <div className="card">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
          <CalendarCheck className="w-5 h-5 text-primary-500" />
          <h2 className="text-base font-semibold text-gray-900">
            Today's Arrivals ({d.arrivalsToday.length})
          </h2>
        </div>
        {d.arrivalsToday.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-gray-400">No arrivals today</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Guest</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Room</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Guests</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {d.arrivalsToday.map(r => <GuestRow key={r.id} r={r} type="arrival" />)}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Today's departures */}
      <div className="card">
        <div className="flex items-center gap-2 px-6 py-4 border-b border-gray-100">
          <CalendarX className="w-5 h-5 text-amber-500" />
          <h2 className="text-base font-semibold text-gray-900">
            Today's Departures ({d.departuresToday.length})
          </h2>
        </div>
        {d.departuresToday.length === 0 ? (
          <div className="px-6 py-8 text-center text-sm text-gray-400">No departures today</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Guest</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Room</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Guests</th>
                  <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {d.departuresToday.map(r => <GuestRow key={r.id} r={r} type="departure" />)}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
