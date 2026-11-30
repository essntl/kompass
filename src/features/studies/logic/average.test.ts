import { describe, expect, it } from 'vitest';
import { clampAverage, parseAverage, resolveAverage } from './average';

describe('resolveAverage', () => {
  it('uses the grades when there are any', () => {
    expect(resolveAverage({ graded: 4.04, manual: null, preferManual: false })).toEqual({ value: 4, source: 'grades' });
    expect(resolveAverage({ graded: 4.04, manual: 3.2, preferManual: false })).toEqual({ value: 4, source: 'grades' });
  });

  it('uses the typed average without grades, or when the student chose it', () => {
    expect(resolveAverage({ graded: null, manual: 3.2, preferManual: false })).toEqual({ value: 3.2, source: 'manual' });
    expect(resolveAverage({ graded: 4.04, manual: 3.2, preferManual: true })).toEqual({ value: 3.2, source: 'manual' });
  });

  it('has nothing without grades or a typed average', () => {
    expect(resolveAverage({ graded: null, manual: null, preferManual: true })).toEqual({ value: null, source: 'none' });
  });
});

describe('parseAverage', () => {
  it('accepts a decimal comma or point and rounds to one decimal', () => {
    expect(parseAverage('4,2')).toBe(4.2);
    expect(parseAverage(' 4.25 ')).toBe(4.3);
    expect(parseAverage('5')).toBe(5);
  });

  it('rejects text and values outside 1–6', () => {
    expect(parseAverage('')).toBeNull();
    expect(parseAverage('fire')).toBeNull();
    expect(parseAverage('0,9')).toBeNull();
    expect(parseAverage('6,1')).toBeNull();
    expect(parseAverage('-3')).toBeNull();
  });

  it('clamps stored values', () => {
    expect(clampAverage(7)).toBe(6);
    expect(clampAverage(0)).toBe(1);
    expect(clampAverage(4.04)).toBe(4);
  });
});
