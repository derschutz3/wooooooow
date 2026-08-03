/** @vitest-environment node */

import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from './app';

describe('flight watch api', () => {
  it('responde health check', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('retorna deals em fallback quando nao ha credenciais', async () => {
    const response = await request(app).get('/api/deals/trending');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(Array.isArray(response.body.data.national)).toBe(true);
    expect(Array.isArray(response.body.data.international)).toBe(true);
  });

  it('retorna Santiago do Chile na busca de localidades internacionais', async () => {
    const response = await request(app).get('/api/locations/search').query({
      q: 'santiago',
      scope: 'international',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data[0]?.code).toBe('SCL');
    expect(response.body.data.some((location: { code: string }) => location.code === 'SCL')).toBe(true);
  });

  it('respeita o destino solicitado no fallback de voos para Santiago', async () => {
    const response = await request(app).get('/api/flights/search').query({
      originCode: 'GRU',
      destinationCode: 'SCL',
      departureDate: '2026-09-15',
      returnDate: '2026-09-22',
      scope: 'international',
      adults: 1,
      travelClass: 'ECONOMY',
    });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.source).toBe('fallback');
    expect(response.body.data.offers.length).toBeGreaterThan(0);
    expect(response.body.data.offers[0].originCode).toBe('GRU');
    expect(response.body.data.offers[0].destinationCode).toBe('SCL');
    expect(response.body.data.offers[0].destinationCity).toBe('Santiago');
  });

  it('protege alertas quando usuario nao esta autenticado', async () => {
    const response = await request(app).get('/api/alerts');

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('permite registrar, sair, entrar novamente e acessar alertas', async () => {
    const email = `teste.${Date.now()}@aeroradar.dev`;
    const agent = request.agent(app);

    const registerResponse = await agent.post('/api/auth/register').send({
      name: 'Usuario Teste',
      email,
      password: 'SenhaSegura123',
    });

    expect(registerResponse.status).toBe(201);
    expect(registerResponse.body.data.email).toBe(email);

    const meResponse = await agent.get('/api/auth/me');
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.name).toBe('Usuario Teste');

    const alertsResponse = await agent.get('/api/alerts');
    expect(alertsResponse.status).toBe(200);

    const logoutResponse = await agent.post('/api/auth/logout');
    expect(logoutResponse.status).toBe(200);

    const loginResponse = await agent.post('/api/auth/login').send({
      email,
      password: 'SenhaSegura123',
    });

    expect(loginResponse.status).toBe(200);

    const alertsAfterLogin = await agent.get('/api/alerts');
    expect(alertsAfterLogin.status).toBe(200);
  });
});
