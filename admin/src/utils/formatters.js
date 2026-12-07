export const formatCurrencyPKR = (amount) => {
  return `PKR ${Number(amount || 0).toLocaleString('en-PK')}`;
};

export const formatCompactCurrencyPKR = (amount) => {
  const value = Number(amount || 0);
  if (value >= 1_000_000) {
    return `PKR ${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `PKR ${(value / 1_000).toFixed(1)}K`;
  }
  return formatCurrencyPKR(value);
};

export const getInitials = (name, fallback = 'AD') => {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};
