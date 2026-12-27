import { describe, expect, it } from 'vitest';
import { estimateFinish, goalProgress, goalSaved, growthStage, neededPerPeriod, sampleData, validateImport } from './domain';

describe('growth stages', () => {
  it('maps progress to plant stages', () => {
    expect(growthStage(0)).toBe('benih');
    expect(growthStage(10)).toBe('tunas');
    expect(growthStage(30)).toBe('muda');
    expect(growthStage(60)).toBe('lebat');
    expect(growthStage(90)).toBe('kuncup');
    expect(growthStage(100)).toBe('panen');
  });
});

describe('goal calculations', () => {
  it('computes saved amount and progress from entries', () => {
    const data = sampleData();
    const goal = data.goals[0];
    expect(goalSaved(goal, data.entries)).toBeGreaterThan(goal.initial);
    expect(goalProgress(goal, data.entries)).toBeGreaterThan(0);
    expect(goalProgress(goal, data.entries)).toBeLessThanOrEqual(100);
  });
  it('computes needed savings and finish estimate', () => {
    const data = sampleData();
    const need = neededPerPeriod(data.goals[0], data.entries, '2026-01-01');
    expect(need.remaining).toBeGreaterThan(0);
    expect(need.perWeek).toBeGreaterThan(need.perDay);
    expect(estimateFinish(data.goals[0], data.entries, '2026-01-01')).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe('import validation', () => {
  it('accepts official sample backup', () => {
    expect(validateImport(sampleData()).ok).toBe(true);
  });
  it('rejects incomplete or unsafe backups', () => {
    expect(validateImport({ version: 1, goals: [] }).ok).toBe(false);
    const bad = sampleData();
    bad.entries[0].goalId = 'missing-goal';
    expect(validateImport(bad).ok).toBe(false);
    const badAmount = sampleData();
    badAmount.goals[0].target = Number.NaN;
    expect(validateImport(badAmount).ok).toBe(false);
  });
});
