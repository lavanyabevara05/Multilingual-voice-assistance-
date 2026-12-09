import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../backend/app.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Pushkara Mitra Backend API', () => {
  it('GET /api/health returns ok status and json-fallback mode', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'pushkara-mitra-backend');
  });

  it('POST /api/chat returns demo FAQ answer for drinking water query', async () => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Where is drinking water?', language: 'en' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.matched, true);
    assert.equal(body.data.isDemoData, true);
    assert.equal(body.data.needsEscalation, false);
  });

  it('POST /api/chat offers helpdesk escalation for unmatched query', async () => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'What is the VIP helicopter landing fee for 2027?',
        language: 'en',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.matched, false);
    assert.equal(body.data.needsEscalation, true);
  });

  it('GET /api/emergency returns demo placeholder contacts', async () => {
    const res = await fetch(`${baseUrl}/api/emergency`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.isDemoData, true);
    assert.ok(Array.isArray(body.data) && body.data.length > 0);
  });

  it('POST /api/tickets creates a helpdesk ticket and GET /api/tickets lists it', async () => {
    const createRes = await fetch(`${baseUrl}/api/tickets`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pilgrimName: 'Test Pilgrim',
        language: 'te',
        question: 'Need wheelchair assistance near ghat',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.success, true);
    assert.ok(created.data.ticketCode);

    const listRes = await fetch(`${baseUrl}/api/tickets`);
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.ok(listBody.data.some((t) => t.ticketCode === created.data.ticketCode));
  });
});
