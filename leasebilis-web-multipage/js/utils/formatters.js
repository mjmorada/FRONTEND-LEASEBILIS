export function formatPHP(amount) {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    maximumFractionDigits: 0
  }).format(amount);
}

export function formatShortPHP(amount) {
  if (amount >= 1000) {
    return `₱${(amount / 1000).toFixed(amount % 1000 === 0 ? 0 : 1)}k`;
  }
  return `₱${amount}`;
}

export function getStatusBadgeClass(status) {
  const normalized = String(status).toLowerCase();
  if (['active', 'approved', 'paid', 'verified'].includes(normalized)) return 'badge-green';
  if (['pending', 'under review', 'upcoming', 'viewing scheduled'].includes(normalized)) return 'badge-amber';
  if (['declined', 'overdue', 'cancelled'].includes(normalized)) return 'badge-red';
  return 'badge-neutral';
}

export function escapeHTML(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
