export const formatPKR = (amount) => {
  const num = Number(amount || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return `PKR ${num.toLocaleString('en-PK', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
};
