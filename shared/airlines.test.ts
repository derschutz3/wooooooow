import { describe, expect, it } from 'vitest';
import { buildAirlineBookingUrl, getAirlineSite } from './airlines';

describe('airline directory', () => {
  it('retorna o site oficial da companhia quando o codigo existe', () => {
    expect(getAirlineSite('G3')?.name).toBe('GOL');
    expect(getAirlineSite('G3')?.url).toContain('voegol');
  });

  it('retorna nulo quando o codigo nao esta mapeado', () => {
    expect(getAirlineSite('ZZ')).toBeNull();
  });

  it('gera link de compra com rota e datas para a companhia', () => {
    const booking = buildAirlineBookingUrl('AA', {
      originCode: 'GRU',
      destinationCode: 'MIA',
      departureDate: '2026-11-02',
      returnDate: '2026-11-12',
      adults: 1,
      travelClass: 'ECONOMY',
    });

    expect(booking?.url).toContain('aa.com');
    expect(booking?.url).toContain('GRU-MIA-2026-11-02');
  });

  it('usa o endpoint valido de oferta da LATAM com origem, destino e datas', () => {
    const booking = buildAirlineBookingUrl('LATAM', {
      originCode: 'BSB',
      destinationCode: 'FOR',
      departureDate: '2026-08-28',
      returnDate: '2026-09-02',
      adults: 1,
      travelClass: 'ECONOMY',
    });

    expect(booking?.url).toContain('latamairlines.com/br/pt/oferta-voos');
    expect(booking?.url).toContain('origin=BSB');
    expect(booking?.url).toContain('destination=FOR');
    expect(booking?.url).toContain('trip=RT');
  });

  it('usa o motor oficial de compra da GOL em vez da home institucional', () => {
    const booking = buildAirlineBookingUrl('G3', {
      originCode: 'GRU',
      destinationCode: 'POA',
      departureDate: '2026-09-03',
      returnDate: '2026-09-08',
      adults: 1,
      travelClass: 'ECONOMY',
    });

    expect(booking?.url).toBe('https://b2c.voegol.com.br/compra');
  });
});
