import { describe, expect, it } from 'vitest';
import { isWeddingScanClosed } from '../services/weddingScanWindow.js';

describe('fenêtre de scan du billet', () => {
  const wedding = '2026-12-29T00:00:00.000Z';

  it('autorise le scan le jour du mariage', () => {
    expect(isWeddingScanClosed(wedding, new Date('2026-12-29T18:00:00.000Z'))).toBe(false);
  });

  it('autorise encore le scan le lendemain', () => {
    expect(isWeddingScanClosed(wedding, new Date('2026-12-30T18:00:00.000Z'))).toBe(false);
  });

  it('ferme le scan deux jours après la date du mariage', () => {
    expect(isWeddingScanClosed(wedding, new Date('2026-12-31T10:00:00.000Z'))).toBe(true);
  });

  it('laisse le scan ouvert avant le mariage', () => {
    expect(isWeddingScanClosed(wedding, new Date('2026-12-20T10:00:00.000Z'))).toBe(false);
  });
});
