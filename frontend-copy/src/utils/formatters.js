export const formatStatusLabel = (status) => {
  if (!status) return 'Open';
  return status
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

export const getStatusClass = (status) => {
  switch (status) {
    case 'RESOLVED':
      return 'status-resolved';
    case 'IN_PROGRESS':
      return 'status-progress';
    case 'REJECTED':
      return 'status-rejected';
    case 'ASSIGNED':
      return 'status-assigned';
    default:
      return 'status-pending';
  }
};

export const formatDateTime = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const getDashboardPathByRole = (role) => {
  switch (role) {
    case 'ADMIN':
      return '/admin/dashboard';
    case 'STAFF':
      return '/staff/dashboard';
    case 'STUDENT':
    default:
      return '/student-dashboard';
  }
};
