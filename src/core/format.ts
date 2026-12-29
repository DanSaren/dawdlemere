const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No'];

/** 1234567 becomes "1.23M". Small numbers keep one decimal when asked to. */
export function short(n: number, decimals = 0): string {
  if (n < 1000) return n < 100 && decimals ? n.toFixed(decimals).replace(/\.0+$/, '') : String(Math.floor(n + 1e-6));
  let unit = Math.floor(Math.log10(n) / 3);
  if (unit >= UNITS.length) return n.toExponential(2).replace('e+', 'e');
  let value = n / 1000 ** unit;
  if (value >= 999.5) {
    unit++;
    value = Math.max(1, n / 1000 ** unit);
  }
  return `${value < 10 ? (Math.floor(value * 100) / 100).toFixed(2) : value < 100 ? (Math.floor(value * 10) / 10).toFixed(1) : Math.floor(value)}${UNITS[unit] ?? ''}`;
}

export const percent = (n: number, decimals = 0): string => `${(n * 100).toFixed(decimals).replace(/\.0+$/, '')}%`;

/** 4000 becomes "1h 6m". */
export function span(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m ${s % 60}s`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
}

export const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** Once, twice, 3 times. */
export const times = (n: number): string => (n === 1 ? 'once' : n === 2 ? 'twice' : `${short(n)} times`);
