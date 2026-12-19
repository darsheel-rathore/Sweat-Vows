import { describe, expect, it } from 'vitest';
import { roleOf } from '../lib/gate';
import { fmtDate, niceTicks, progressPct, project, slopePerDay } from '../lib/stats';

describe('roleOf (access gate)', () => {
  it('accepts only exact admin/member', () => {
    expect(roleOf({ role: 'admin' })).toBe('admin');
    expect(roleOf({ role: 'member' })).toBe('member');
  });
  it('denies everything else (bypass attempts)', () => {
    for (const bad of [undefined, null, {}, 'admin', { role: 'ADMIN' }, { role: ' admin' }, { role: ['admin'] }, { role: { x: 'admin' } }, { roles: 'admin' }, { role: true }]) {
      expect(roleOf(bad)).toBeNull();
    }
  });
});

const week = (n: number) => new Date(Date.UTC(2026, 11, 1 + n * 7)).toISOString().slice(0, 10);

describe('progress and projection', () => {
  it('progress is 0 at start, 100 at target, negative on gain', () => {
    expect(progressPct(90, 90, 80)).toBe(0);
    expect(progressPct(90, 85, 80)).toBe(50);
    expect(progressPct(90, 80, 80)).toBe(100);
    expect(progressPct(90, 92, 80)).toBeLessThan(0);
  });
  it('needs 7+ days of data before a pace', () => {
    expect(slopePerDay([{ on_date: week(0), weight_kg: 90 }], week(0))).toBeNull();
    expect(slopePerDay([{ on_date: '2026-12-01', weight_kg: 90 }, { on_date: '2026-12-03', weight_kg: 89 }], '2026-12-03')).toBeNull();
  });
  it('1 kg/week loss, 4 kg to go, wedding in 10 weeks => on track', () => {
    const e = [0, 1, 2, 3].map((i) => ({ on_date: week(i), weight_kg: 90 - i }));
    const p = project(e, 83, week(13), week(3));
    expect(p.ratePerWeek).toBeCloseTo(-1, 5);
    expect(p.onTrack).toBe(true);
    expect(p.eta).toBe(week(7)); // 87 -> 83 is 4 more weeks after week 3
  });
  it('gaining or flat is never on track; reached target is done', () => {
    const up = [0, 1, 2].map((i) => ({ on_date: week(i), weight_kg: 90 + i }));
    expect(project(up, 80, week(20), week(2)).onTrack).toBe(false);
    expect(project([{ on_date: week(0), weight_kg: 79 }], 80, null, week(0)).reached).toBe(true);
  });
});

describe('chart helpers', () => {
  it('ticks are round and cover the data', () => {
    expect(niceTicks(0, 100)).toEqual([0, 50, 100]);
    expect(niceTicks(75, 82.5)).toEqual([74, 76, 78, 80, 82, 84]);
    expect(niceTicks(80, 80)).toEqual([80, 80.5]);
    expect(niceTicks(-12, 100)[0]).toBeLessThanOrEqual(-12);
  });
  it('formats dates without locale differences', () => expect(fmtDate('2026-09-05')).toBe('5 Sep 2026'));
});
