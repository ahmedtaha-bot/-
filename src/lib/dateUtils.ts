export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getWeekKey(date: Date = new Date()): string {
  const temp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = temp.getUTCDay() || 7;
  temp.setUTCDate(temp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(temp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((temp.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${temp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekBounds(date: Date = new Date()): { start: string; end: string } {
  const d = new Date(date);
  // Arabic school week starts Sunday (0)
  const day = d.getDay();
  const start = new Date(d);
  start.setDate(d.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start: getDateKey(start), end: getDateKey(end) };
}

export function formatArabicDate(isoOrDateKey: string): string {
  if (!isoOrDateKey) return '';
  const date = isoOrDateKey.length === 10 ? new Date(`${isoOrDateKey}T12:00:00`) : new Date(isoOrDateKey);
  if (Number.isNaN(date.getTime())) return isoOrDateKey;
  return new Intl.DateTimeFormat('ar-EG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatArabicTime(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatArabicDateTime(iso: string): string {
  if (!iso) return '';
  return `${formatArabicDate(iso)} · ${formatArabicTime(iso)}`;
}

export function getRecentDays(count: number): { dateKey: string; label: string }[] {
  const out: { dateKey: string; label: string }[] = [];
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    out.push({
      dateKey: getDateKey(d),
      label: new Intl.DateTimeFormat('ar-EG', { weekday: 'short', day: 'numeric' }).format(d),
    });
  }
  return out;
}

export function getRecentWeeks(count: number): { weekKey: string; label: string }[] {
  const out: { weekKey: string; label: string }[] = [];
  const seen = new Set<string>();
  const now = new Date();
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i * 7);
    const wk = getWeekKey(d);
    if (!seen.has(wk)) {
      seen.add(wk);
      out.push({
        weekKey: wk,
        label: `أسبوع ${wk.split('-W')[1]}`,
      });
    }
  }
  return out;
}
