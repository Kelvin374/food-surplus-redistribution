
interface StatusBadgeProps {
  status: string;
}

export default function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase().replace(/_/g, '-');

  const labels: Record<string, string> = {
    available: 'Available',
    'partially-claimed': 'Partially claimed',
    claimed: 'Claimed',
    'picked-up': 'Picked up',
    expired: 'Expired',
    cancelled: 'Cancelled',
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
  };

  return (
    <span className={`status-badge status-${normalized}`}>
      {labels[normalized] || status.replace(/_/g, ' ')}
    </span>
  );
}
