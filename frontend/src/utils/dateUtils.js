/**
 * Format an order date consistently (e.g., "Sep 21, 2026"), falling back to
 * createdAt / created_at whenever raw date is empty or a stale literal "Today".
 */
export function formatOrderDate(orderOrDate, createdAt) {
  const rawDate =
    orderOrDate && typeof orderOrDate === 'object'
      ? orderOrDate.date
      : orderOrDate;
  const rawCreatedAt =
    orderOrDate && typeof orderOrDate === 'object'
      ? orderOrDate.createdAt || orderOrDate.created_at
      : createdAt;

  const cleanDate = typeof rawDate === 'string' ? rawDate.trim() : '';
  if (cleanDate && cleanDate.toLowerCase() !== 'today') {
    return cleanDate;
  }

  if (rawCreatedAt) {
    const parsed = new Date(rawCreatedAt);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }

  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
