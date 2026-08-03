import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDate, formatDuration, formatTrend } from './formatters';

describe('formatters', () => {
  it('formata moeda em pt-BR', () => {
    expect(formatCurrency(1289)).toContain('1.289');
  });

  it('formata duracao em horas e minutos', () => {
    expect(formatDuration(145)).toBe('2h 25m');
  });

  it('formata datas curtas para exibicao', () => {
    expect(formatDate('2026-08-20').toLowerCase()).toContain('ago');
  });

  it('formata tendencia com sinal', () => {
    expect(formatTrend(-12)).toBe('-12%');
    expect(formatTrend(8)).toBe('+8%');
  });
});
