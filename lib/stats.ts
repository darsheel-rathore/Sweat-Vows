export const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

const MS_DAY = 864e5;
export const dayNum = (iso: string) => Date.parse(iso + 'T00:00:00Z') / MS_DAY;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
// Built by hand, not toLocaleDateString: server and phone must print the same text.
export const fmtDate = (iso: string) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]} ${iso.slice(0, 4)}`;

/** One colour per person, by join order. */
export const COLORS = ['#e0634d', '#2a78d6'];

/** Round axis ticks (1, 2 or 5 times a power of ten) that cover lo..hi. */
export function niceTicks(lo: number, hi: number): number[] {
  const raw = Math.max(hi - lo, 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw - 1e-9)!;
  const from = Math.floor(lo / step + 1e-9), to = Math.max(Math.ceil(hi / step - 1e-9), from + 1);
  return Array.from({ length: to - from + 1 }, (_, i) => Number(((from + i) * step).toFixed(6)));
}

/** 0 at start weight, 100 at target. Unclamped so a gain shows as negative. */
export function progressPct(start: number, current: number, target: number) {
  if (start === target) return current <= target ? 100 : 0;
  return ((start - current) / (start - target)) * 100;
}

type Pt = { on_date: string; weight_kg: number };

/** Least-squares kg/day over the last 28 days. Needs 2+ points spanning 7+ days, else null. */
export function slopePerDay(entries: Pt[], today: string): number | null {
  const pts = entries.filter((e) => dayNum(today) - dayNum(e.on_date) <= 28);
  if (pts.length < 2) return null;
  const xs = pts.map((e) => dayNum(e.on_date));
  if (Math.max(...xs) - Math.min(...xs) < 7) return null;
  const n = pts.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = pts.reduce((a, e) => a + e.weight_kg, 0) / n;
  let num = 0, den = 0;
  pts.forEach((e, i) => { num += (xs[i] - mx) * (e.weight_kg - my); den += (xs[i] - mx) ** 2; });
  return num / den;
}

export type Projection = {
  reached: boolean;
  ratePerWeek: number | null;   // kg/week, negative = losing
  neededPerWeek: number | null; // kg/week needed to hit target by the wedding (positive number)
  eta: string | null;           // ISO date at the current pace
  onTrack: boolean | null;      // null = not enough data / no wedding date
};

export function project(entries: Pt[], target: number, wedding: string | null, today: string): Projection {
  const current = entries[entries.length - 1].weight_kg;
  const remaining = current - target;
  const slope = slopePerDay(entries, today);
  const daysLeft = wedding ? dayNum(wedding) - dayNum(today) : null;
  const neededPerWeek = remaining > 0 && daysLeft != null ? remaining / (Math.max(daysLeft, 1) / 7) : null;
  if (remaining <= 0) return { reached: true, ratePerWeek: slope == null ? null : slope * 7, neededPerWeek: null, eta: null, onTrack: true };
  if (slope == null) return { reached: false, ratePerWeek: null, neededPerWeek, eta: null, onTrack: null };
  if (slope >= 0) return { reached: false, ratePerWeek: slope * 7, neededPerWeek, eta: null, onTrack: false };
  const etaDays = remaining / -slope;
  return {
    reached: false,
    ratePerWeek: slope * 7,
    neededPerWeek,
    eta: new Date((dayNum(today) + etaDays) * MS_DAY).toISOString().slice(0, 10),
    onTrack: daysLeft == null ? null : etaDays <= daysLeft,
  };
}
