import { describe, it, expect } from 'vitest';
import { rescoreStoredHand, type StoredHandRow } from '../../src/mahjong/rescore.ts';

describe('rescoreStoredHand', () => {
  it('a hand already scored under the current rules comes back unchanged', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'pong', tiles: ['1b', '1b', '1b'], concealed: true },
        { type: 'pong', tiles: ['5b', '5b', '5b'], concealed: false },
        { type: 'pong', tiles: ['9b', '9b', '9b'], concealed: false },
        { type: 'pong', tiles: ['Gd', 'Gd', 'Gd'], concealed: false },
        { type: 'pair', tiles: ['3b', '3b'], concealed: true, winTile: '3b' },
      ],
      method: 'self-pick',
      winnerId: 'A',
      handValue: 18,
      appliedRules: [
        { name: 'allPongs', points: 4 },
        { name: 'selfPick', points: 1 },
        { name: 'littleAndBigPong', points: 1 },
        { name: 'jadeDragon', points: 12 },
      ],
      scores: { A: 57, B: -19, C: -19, D: -19 },
    };
    const result = rescoreStoredHand(row);
    expect(result.appliedRules).toEqual(row.appliedRules);
    expect(result.handValue).toBe(18);
    expect(result.scores).toEqual(row.scores);
  });

  it('folds All Pongs and Little/Big Pong into Semi 1\'s or 9\'s Pongs, keeping zero scores at zero', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'pong', tiles: ['1d', '1d', '1d'], concealed: true },
        { type: 'pong', tiles: ['9d', '9d', '9d'], concealed: false },
        { type: 'pong', tiles: ['9b', '9b', '9b'], concealed: false },
        { type: 'pong', tiles: ['Ew', 'Ew', 'Ew'], concealed: false },
        { type: 'pair', tiles: ['Wd', 'Wd'], concealed: true, winTile: 'Wd' },
      ],
      method: 'discard',
      winnerId: 'B',
      handValue: 14,
      appliedRules: [
        { name: 'windPong', points: 1 },
        { name: 'canOnlyWinWithOne', points: 1 },
        { name: 'allPongs', points: 4 },
        { name: 'semi19sPongs', points: 8 },
      ],
      scores: { A: 0, B: 15, C: -15, D: 0 },
    };
    const result = rescoreStoredHand(row);
    expect(result.appliedRules).toEqual([
      { name: 'windPong', points: 1 },
      { name: 'canOnlyWinWithOne', points: 1 },
      { name: 'semi19sPongs', points: 12 },
    ]);
    expect(result.handValue).toBe(14);
    expect(result.scores).toEqual({ A: 0, B: 15, C: -15, D: 0 });
  });

  it('backfills the No Flowers and No Honors stack onto a heavenly hand (25 -> 28)', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'pong', tiles: ['3b', '3b', '3b'], concealed: true },
        { type: 'pong', tiles: ['7d', '7d', '7d'], concealed: true },
        { type: 'chow', tiles: ['4c', '5c', '6c'], concealed: true },
        { type: 'chow', tiles: ['1d', '2d', '3d'], concealed: true },
        { type: 'pair', tiles: ['8b', '8b'], concealed: true },
      ],
      method: 'self-pick',
      winnerId: 'A',
      handValue: 25,
      appliedRules: [
        { name: 'pairOf258', points: 1 },
        { name: 'heavenlyHand', points: 24 },
      ],
      scores: { A: 78, B: -26, C: -26, D: -26 },
    };
    const result = rescoreStoredHand(row);
    expect(result.appliedRules).toEqual([
      { name: 'pairOf258', points: 1 },
      { name: 'noFlowersNoHonors', points: 3 },
      { name: 'heavenlyHand', points: 24 },
    ]);
    expect(result.handValue).toBe(28);
    expect(result.scores).toEqual({ A: 87, B: -29, C: -29, D: -29 });
  });

  it('carries a stored 2 Kong Mahjong through as a declared special and stacks the flowerless 3', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'kong', tiles: ['3b', '3b', '3b', '3b'], concealed: false },
        { type: 'kong', tiles: ['7c', '7c', '7c', '7c'], concealed: false },
        { type: 'chow', tiles: ['4d', '5d', '6d'], concealed: false, winTile: '6d' },
        { type: 'pong', tiles: ['2d', '2d', '2d'], concealed: false },
        { type: 'pair', tiles: ['8b', '8b'], concealed: true },
      ],
      method: 'discard',
      winnerId: 'A',
      handValue: 14,
      appliedRules: [
        { name: 'pairOf258', points: 1 },
        { name: 'kong', points: 2 },
        { name: 'twoKongMahjong', points: 8 },
        { name: 'no19sNoHonors', points: 3 },
      ],
      scores: { A: 14, B: -14, C: 0, D: 0 },
    };
    const result = rescoreStoredHand(row);
    expect(result.appliedRules).toEqual([
      { name: 'pairOf258', points: 1 },
      { name: 'kong', points: 2 },
      { name: 'noFlowersNoHonors', points: 3 },
      { name: 'twoKongMahjong', points: 8 },
      { name: 'no19sNoHonors', points: 3 },
    ]);
    expect(result.handValue).toBe(17);
    expect(result.scores).toEqual({ A: 17, B: -17, C: 0, D: 0 });
  });

  it('a stored earthly hand keeps the winner off the dealer seat and gains the flowerless 3 (18 -> 21)', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'chow', tiles: ['1b', '2b', '3b'], concealed: true, winTile: '2b' },
        { type: 'pong', tiles: ['6d', '6d', '6d'], concealed: true },
        { type: 'chow', tiles: ['4c', '5c', '6c'], concealed: true },
        { type: 'pong', tiles: ['9b', '9b', '9b'], concealed: true },
        { type: 'pair', tiles: ['5d', '5d'], concealed: true },
      ],
      method: 'discard',
      winnerId: 'D',
      handValue: 18,
      appliedRules: [
        { name: 'pairOf258', points: 1 },
        { name: 'canOnlyWinWithOne', points: 1 },
        { name: 'earthlyHand', points: 16 },
      ],
      scores: { A: -18, B: 0, C: 0, D: 18 },
    };
    const result = rescoreStoredHand(row);
    expect(result.appliedRules).toEqual([
      { name: 'pairOf258', points: 1 },
      { name: 'canOnlyWinWithOne', points: 1 },
      { name: 'noFlowersNoHonors', points: 3 },
      { name: 'earthlyHand', points: 16 },
    ]);
    expect(result.handValue).toBe(21);
    expect(result.scores).toEqual({ A: -21, B: 0, C: 0, D: 21 });
  });

  it('preserves each payer\'s dealer-bonus component through the rescore', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'pong', tiles: ['3b', '3b', '3b'], concealed: true },
        { type: 'pong', tiles: ['7d', '7d', '7d'], concealed: true },
        { type: 'chow', tiles: ['4c', '5c', '6c'], concealed: true },
        { type: 'chow', tiles: ['1d', '2d', '3d'], concealed: true },
        { type: 'pair', tiles: ['8b', '8b'], concealed: true },
      ],
      method: 'self-pick',
      winnerId: 'A',
      // Dealer paid a 2-point bonus on top of the 25: 27 instead of 25.
      handValue: 25,
      appliedRules: [
        { name: 'pairOf258', points: 1 },
        { name: 'heavenlyHand', points: 24 },
      ],
      scores: { A: 77, B: -27, C: -25, D: -25 },
    };
    const result = rescoreStoredHand(row);
    expect(result.handValue).toBe(28);
    expect(result.scores).toEqual({ A: 86, B: -30, C: -28, D: -28 });
  });

  it('rejects a row whose stored payment is inconsistent with its hand value', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'chow', tiles: ['1b', '2b', '3b'], concealed: true, winTile: '2b' },
        { type: 'chow', tiles: ['4b', '5b', '6b'], concealed: true },
        { type: 'chow', tiles: ['4c', '5c', '6c'], concealed: true },
        { type: 'pong', tiles: ['9b', '9b', '9b'], concealed: true },
        { type: 'pair', tiles: ['5d', '5d'], concealed: true },
      ],
      method: 'discard',
      winnerId: 'D',
      handValue: 18,
      appliedRules: [{ name: 'cleanDoorstep', points: 1 }],
      scores: { A: -12, B: 0, C: 0, D: 12 },
    };
    expect(() => rescoreStoredHand(row)).toThrow(/inconsistent/);
  });

  it('rejects a row with no payers', () => {
    const row: StoredHandRow = {
      melds: [
        { type: 'chow', tiles: ['1b', '2b', '3b'], concealed: true, winTile: '2b' },
        { type: 'chow', tiles: ['4b', '5b', '6b'], concealed: true },
        { type: 'chow', tiles: ['4c', '5c', '6c'], concealed: true },
        { type: 'pong', tiles: ['9b', '9b', '9b'], concealed: true },
        { type: 'pair', tiles: ['5d', '5d'], concealed: true },
      ],
      method: 'discard',
      winnerId: 'D',
      handValue: 18,
      appliedRules: [{ name: 'cleanDoorstep', points: 1 }],
      scores: { A: 0, B: 0, C: 0, D: 0 },
    };
    expect(() => rescoreStoredHand(row)).toThrow(/no payers/);
  });
  it('corrects a mis-scanned chow in place and keeps the dealer bonus (prod hand 677)', () => {
    // Scanned as 7-8-9 Bam, actually 6-7-8: Semi Mixed 1s or 9s (4) drops and
    // No 1s or 9s with Honors (1) applies instead (16 -> 13).
    const stored: StoredHandRow = {
      melds: [
        { type: 'pong', tiles: ['Nw', 'Nw', 'Nw'], concealed: false },
        { type: 'kong', tiles: ['Ww', 'Ww', 'Ww', 'Ww'], concealed: false },
        { type: 'pair', tiles: ['Gd', 'Gd'], concealed: true, winTile: 'Gd' },
        { type: 'chow', tiles: ['9b', '7b', '8b'], concealed: true },
        { type: 'pong', tiles: ['Wd', 'Wd', 'Wd'], concealed: false },
        { type: 'flower', tiles: ['F', 'F', 'F'], concealed: false },
      ],
      method: 'discard',
      winnerId: 'min',
      handValue: 16,
      appliedRules: [
        { name: 'flower', points: 3 }, { name: 'dragonPong', points: 1 }, { name: 'windPong', points: 1 },
        { name: 'windKong', points: 2 }, { name: 'canOnlyWinWithOne', points: 1 },
        { name: 'semiPure', points: 4 }, { name: 'semiMixed19s', points: 4 },
      ],
      scores: { min: 17, kurtis: -17 },
    };
    expect(rescoreStoredHand(stored).handValue).toBe(16);
    const corrected = stored.melds.map(m => m.type === 'chow' ? { ...m, tiles: ['6b', '7b', '8b'] } : m);
    const result = rescoreStoredHand({ ...stored, melds: corrected });
    expect(result.handValue).toBe(13);
    expect(result.appliedRules.some(r => r.name === 'semiMixed19s')).toBe(false);
    expect(result.appliedRules.some(r => r.name === 'no19sWithHonors')).toBe(true);
    expect(result.scores).toEqual({ min: 14, kurtis: -14 });
  });
});
