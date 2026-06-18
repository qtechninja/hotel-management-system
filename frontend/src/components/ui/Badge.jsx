const variants = {
  available:   'bg-emerald-50 text-emerald-700',
  occupied:    'bg-blue-50 text-blue-700',
  cleaning:    'bg-amber-50 text-amber-700',
  maintenance: 'bg-red-50 text-red-700',
  confirmed:   'bg-primary-50 text-primary-700',
  checked_in:  'bg-emerald-50 text-emerald-700',
  checked_out: 'bg-gray-100 text-gray-600',
  cancelled:   'bg-red-50 text-red-700',
  success:     'bg-emerald-50 text-emerald-700',
  warning:     'bg-amber-50 text-amber-700',
  danger:      'bg-red-50 text-red-700',
  default:     'bg-gray-100 text-gray-600',
};

export default function Badge({ label, variant = 'default' }) {
  const cls = variants[variant] || variants.default;
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${cls}`}>
      {label}
    </span>
  );
}

export function StatusDot({ status }) {
  const colors = {
    available:   'bg-emerald-400',
    occupied:    'bg-blue-500',
    cleaning:    'bg-amber-400',
    maintenance: 'bg-red-400',
  };
  return <span className={`inline-block w-2 h-2 rounded-full ${colors[status] || 'bg-gray-400'}`} />;
}
