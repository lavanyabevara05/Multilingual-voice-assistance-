import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import mongoose from '../../backend/node_modules/mongoose/index.js';
import jwt from '../../backend/node_modules/jsonwebtoken/index.js';
import app from '../../backend/app.js';
import User, { hashPassword, verifyPassword } from '../../backend/models/User.js';
import FAQ from '../../backend/models/FAQ.js';
import Conversation from '../../backend/models/Conversation.js';
import HelpdeskTicket from '../../backend/models/HelpdeskTicket.js';
import { normalizeText, tokenizeText } from '../../backend/utils/textUtils.js';
import { retrieveFaqResult } from '../../backend/services/knowledgeService.js';
import { createChatController } from '../../backend/controllers/chatController.js';
import { createEmergencyController } from '../../backend/controllers/emergencyController.js';
import { createFaqController } from '../../backend/controllers/faqController.js';
import { createAuthController } from '../../backend/controllers/authController.js';
import {
  signAuthToken,
  createAuthenticateMiddleware,
  requireRole,
} from '../../backend/middleware/authMiddleware.js';
import { errorHandler } from '../../backend/middleware/errorMiddleware.js';

let server;
let baseUrl;
let previousJwtSecret;

const TEST_JWT_SECRET = 'isolated_unit_test_jwt_secret_minimum_32_characters_long';

async function invokeController(handler, req) {
  let statusCode = 200;
  let body = null;
  let nextErr = null;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  await handler(req, res, (err) => {
    nextErr = err;
  });
  if (nextErr) {
    errorHandler(nextErr, req, res, () => {});
  }
  return { statusCode, body };
}

async function invokeMiddleware(mw, req) {
  let statusCode = 200;
  let body = null;
  let nextCalled = false;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(payload) {
      body = payload;
      return this;
    },
  };
  await mw(req, res, (err) => {
    if (!err) nextCalled = true;
  });
  return { statusCode, body, nextCalled };
}

before(async () => {
  previousJwtSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = TEST_JWT_SECRET;

  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (previousJwtSecret === undefined) {
    delete process.env.JWT_SECRET;
  } else {
    process.env.JWT_SECRET = previousJwtSecret;
  }

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('Pushkara Mitra Backend API (Health, Headers, CORS, Errors)', () => {
  it('GET /api/health returns ok status, readiness, and security headers', async () => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.equal(res.headers.get('referrer-policy'), 'no-referrer');
    assert.equal(res.headers.get('x-powered-by'), null);
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.status, 'ok');
    assert.equal(body.service, 'pushkara-mitra-backend');
    assert.equal(body.database.connected, false);
    assert.equal(body.database.mode, 'json-fallback');
    assert.ok(['demo-fallback', 'unavailable'].includes(body.database.readiness));
  });

  it('rejects disallowed CORS origins and handles OPTIONS preflight', async () => {
    const disallowed = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://untrusted.example.invalid' },
    });
    assert.equal(disallowed.status, 403);
    assert.equal(disallowed.headers.get('access-control-allow-origin'), null);

    const preflight = await fetch(`${baseUrl}/api/chat`, {
      method: 'OPTIONS',
      headers: {
        Origin: 'http://localhost:5173',
        'Access-Control-Request-Method': 'POST',
        'Access-Control-Request-Headers': 'Content-Type,x-session-token',
      },
    });
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  });

  it('returns 404 for unknown routes, 400 for malformed JSON and NoSQL operator injection', async () => {
    const notFound = await fetch(`${baseUrl}/api/unknown-route-check`);
    assert.equal(notFound.status, 404);
    const nfBody = await notFound.json();
    assert.equal(nfBody.success, false);

    const badJson = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"message": ',
    });
    assert.equal(badJson.status, 400);
    const bjBody = await badJson.json();
    assert.equal(bjBody.success, false);

    const nosqlBody = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { $ne: '' } }),
    });
    assert.equal(nosqlBody.status, 400);

    const nosqlQuery = await fetch(`${baseUrl}/api/faqs?category[$ne]=general`);
    assert.equal(nosqlQuery.status, 400);
  });

  it('errorHandler maps Mongoose/DB/500 errors safely without leaking internals', () => {
    const mockRes = () => {
      const out = { statusCode: 200, payload: null };
      return {
        out,
        res: {
          status(code) {
            out.statusCode = code;
            return this;
          },
          json(p) {
            out.payload = p;
            return this;
          },
        },
      };
    };

    const dup = new Error('dup');
    dup.code = 11000;
    dup.keyPattern = { email: 1 };
    const r409 = mockRes();
    errorHandler(dup, {}, r409.res, () => {});
    assert.equal(r409.out.statusCode, 409);

    const dbErr = new Error('timeout');
    dbErr.name = 'MongoNetworkTimeoutError';
    const r503 = mockRes();
    errorHandler(dbErr, {}, r503.res, () => {});
    assert.equal(r503.out.statusCode, 503);

    const secretErr = new Error('mongodb+srv://secret-leak-must-not-appear');
    const r500 = mockRes();
    errorHandler(secretErr, {}, r500.res, () => {});
    assert.equal(r500.out.statusCode, 500);
    assert.equal(r500.out.payload.error, 'Internal server error');
  });
});

describe('Pushkara Mitra Verified Knowledge Base & Retrieval', () => {
  const syntheticFaqs = [
    {
      _id: new mongoose.Types.ObjectId(),
      question: 'Where are synthetic water stations in Sector 4?',
      answer: 'Synthetic verified answer: Sector 4 water kiosks are near Gate 2.',
      category: 'facilities',
      language: 'en',
      keywords: ['water', 'kiosk', 'sector 4'],
      sourceName: 'Synthetic Municipal Authority',
      sourceUrl: 'https://example.invalid/water',
      verified: true,
      verifiedAt: '2026-01-15T00:00:00.000Z',
      isDemoData: false,
      sourceNote: 'SYNTHETIC VERIFIED',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      question: 'Unverified demo water note?',
      answer: 'Must be excluded.',
      category: 'facilities',
      language: 'en',
      keywords: ['water', 'demo'],
      verified: false,
      isDemoData: true,
      sourceNote: 'DEMO DATA',
    },
    {
      _id: new mongoose.Types.ObjectId(),
      question: 'Unsourced verified claim?',
      answer: 'Must be excluded because sourceName is missing.',
      category: 'general',
      language: 'en',
      keywords: ['unsourced'],
      verified: true,
      isDemoData: false,
    },
    {
      _id: new mongoose.Types.ObjectId(),
      question: 'పుష్కరాల తాగునీటి కేంద్రాలు ఎక్కడ ఉన్నాయి?',
      answer: 'సింథటిక్ తెలుగు సమాధానం.',
      category: 'facilities',
      language: 'te',
      keywords: ['తాగునీటి', 'పుష్కరాల'],
      sourceName: 'Synthetic Telugu Authority',
      sourceUrl: 'https://example.invalid/te',
      verified: true,
      verifiedAt: '2026-01-15T00:00:00.000Z',
      isDemoData: false,
      sourceNote: 'SYNTHETIC VERIFIED',
    },
  ];

  it('GET /api/faqs excludes unverified demo records and rejects invalid filters', async () => {
    const res = await fetch(`${baseUrl}/api/faqs`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.verifiedOnly, true);
    assert.equal(body.count, 0);
    assert.deepEqual(body.data, []);

    const badCat = await fetch(`${baseUrl}/api/faqs?category=invalid`);
    assert.equal(badCat.status, 400);

    const badLang = await fetch(`${baseUrl}/api/faqs?language=fr`);
    assert.equal(badLang.status, 400);
  });

  it('POST/PATCH/DELETE /api/faqs require admin authentication', async () => {
    const postRes = await fetch(`${baseUrl}/api/faqs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'Test?', answer: 'Test' }),
    });
    assert.equal(postRes.status, 401);

    const patchRes = await fetch(`${baseUrl}/api/faqs/${new mongoose.Types.ObjectId()}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer: 'Updated' }),
    });
    assert.equal(patchRes.status, 401);

    const delRes = await fetch(`${baseUrl}/api/faqs/${new mongoose.Types.ObjectId()}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 401);
  });

  it('preserves Telugu, Hindi, Tamil, and Odia Unicode combining marks and retrieves verified FAQs only', async () => {
    assert.ok(normalizeText('పుష్కరాల తాగునీటి!').includes('పుష్కరాల'));
    assert.ok(normalizeText('पुष्करालु पानी?').includes('पुष्करालु'));
    assert.ok(normalizeText('புஷ்கராலு குடிநீர்!').includes('புஷ்கராலு'));
    assert.ok(normalizeText('ପୁଷ୍କରାଳୁ ପାନୀୟ!').includes('ପୁଷ୍କରାଳୁ'));
    assert.deepEqual(tokenizeText('పుష్కరాల తాగునీటి!'), ['పుష్కరాల', 'తాగునీటి']);

    const exact = await retrieveFaqResult('  WHERE are synthetic WATER stations in Sector 4?! ', {
      verifiedOnly: true,
      recordsOverride: syntheticFaqs,
    });
    assert.equal(exact.matched, true);
    assert.equal(exact.faq.sourceName, 'Synthetic Municipal Authority');

    const excludedDemo = await retrieveFaqResult('Unverified demo water note', {
      verifiedOnly: true,
      recordsOverride: syntheticFaqs,
    });
    assert.equal(excludedDemo.matched, false);

    const excludedUnsourced = await retrieveFaqResult('Unsourced verified claim', {
      verifiedOnly: true,
      recordsOverride: syntheticFaqs,
    });
    assert.equal(excludedUnsourced.matched, false);

    const teMatch = await retrieveFaqResult('పుష్కరాల తాగునీటి', {
      verifiedOnly: true,
      language: 'te',
      recordsOverride: syntheticFaqs,
    });
    assert.equal(teMatch.matched, true);
    assert.equal(teMatch.faq.language, 'te');

    const offline = await retrieveFaqResult('water stations', { verifiedOnly: true });
    assert.equal(offline.matched, false);
    assert.equal(offline.status, 'database-unavailable');
  });

  it('FAQ controller enforces admin role and prevents privilege escalation on verification', async () => {
    const faqCtrl = createFaqController({
      listFaqs: async ({ verifiedOnly }) =>
        verifiedOnly ? syntheticFaqs.filter((f) => f.verified && !f.isDemoData && f.sourceName) : syntheticFaqs,
      addFaq: async (payload) => payload,
    });

    const pub = await invokeController(faqCtrl.handleGetFaqs, { query: {} });
    assert.equal(pub.statusCode, 200);
    assert.equal(pub.body.count, 2);

    const operatorDenied = await invokeController(faqCtrl.handleCreateFaq, {
      user: { authenticated: true, id: String(new mongoose.Types.ObjectId()), role: 'operator' },
      body: { question: 'Q', answer: 'A' },
    });
    assert.equal(operatorDenied.statusCode, 403);

    const adminUnsourced = await invokeController(faqCtrl.handleCreateFaq, {
      user: { authenticated: true, id: String(new mongoose.Types.ObjectId()), role: 'admin' },
      body: { question: 'Q', answer: 'A', verified: true, isDemoData: false },
    });
    assert.equal(adminUnsourced.statusCode, 201);
    assert.equal(adminUnsourced.body.data.verified, false);
  });
});

describe('Pushkara Mitra Chat REST APIs & Anonymous Session Security', () => {
  it('POST /api/chat enforces verified-only fallback, issues session tokens, and validates input', async () => {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Where is drinking water?', language: 'en' }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.data.matched, false);
    assert.equal(body.data.verified, false);
    assert.equal(body.data.isDemoData, false);
    assert.equal(body.data.needsEscalation, true);
    assert.ok(body.data.sessionId && body.data.sessionId.length >= 16);
    assert.ok(body.data.sessionToken && body.data.sessionToken.length >= 32);

    const emptyRes = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: '   ', language: 'en' }),
    });
    assert.equal(emptyRes.status, 400);

    const badLang = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello', language: 'fr' }),
    });
    assert.equal(badLang.status, 400);

    const badChannel = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'Hello', channel: 'sms' }),
    });
    assert.equal(badChannel.status, 400);

    const langsRes = await fetch(`${baseUrl}/api/chat/languages`);
    assert.equal(langsRes.status, 200);
    const langsBody = await langsRes.json();
    assert.ok(Array.isArray(langsBody.data) && langsBody.data.length >= 5);
  });

  it('isolated chat controller verifies anonymous session tokens, rejects cross-session/expired access, and handles verified FAQs', async () => {
    const store = new Map();
    const fakeConvModel = {
      findOne({ sessionId }) {
        return {
          select() {
            return {
              async lean() {
                return store.get(sessionId) || null;
              },
            };
          },
        };
      },
      async findOneAndUpdate({ sessionId }, update) {
        const existing = store.get(sessionId);
        const doc = existing
          ? {
              ...existing,
              ...update.$set,
              messages: [...existing.messages, ...(update.$push?.messages?.$each || [])],
            }
          : {
              _id: new mongoose.Types.ObjectId(),
              ...update.$setOnInsert,
              ...update.$set,
              messages: update.$push?.messages?.$each || [],
            };
        store.set(sessionId, doc);
        return doc;
      },
    };

    const verifiedFaqId = new mongoose.Types.ObjectId();
    const ctrl = createChatController({
      isDatabaseConnected: () => true,
      Conversation: fakeConvModel,
      retrieveFaqResult: async (q) => {
        if (q.includes('nearest')) {
          return {
            matched: false,
            status: 'missing-location',
            needsEscalation: true,
            clarificationPrompt: 'Please share your ghat or sector.',
            candidates: [],
          };
        }
        return {
          matched: true,
          status: 'matched',
          confidence: 0.99,
          faq: {
            _id: verifiedFaqId,
            question: 'Synthetic water kiosk question?',
            answer: 'Synthetic verified water kiosk answer.',
            language: 'en',
            sourceName: 'Synthetic Board',
            sourceUrl: 'https://example.invalid/water',
            sourceNote: 'SYNTHETIC VERIFIED',
            verified: true,
            verifiedAt: '2026-01-15T00:00:00.000Z',
            isDemoData: false,
          },
        };
      },
    });

    const first = await invokeController(ctrl, {
      body: { message: 'Synthetic water kiosk?', language: 'en' },
      headers: {},
      user: null,
    });
    assert.equal(first.statusCode, 200);
    assert.equal(first.body.data.verified, true);
    assert.equal(first.body.data.sourceAttribution.sourceName, 'Synthetic Board');

    const { sessionId, sessionToken } = first.body.data;
    assert.notEqual(store.get(sessionId).sessionTokenHash, sessionToken);

    const contOk = await invokeController(ctrl, {
      body: { sessionId, message: 'nearest ghat?', language: 'en' },
      headers: { 'x-session-token': sessionToken },
      user: null,
    });
    assert.equal(contOk.statusCode, 200);
    assert.equal(contOk.body.data.clarificationRequired, true);

    const missingTok = await invokeController(ctrl, {
      body: { sessionId, message: 'Follow up', language: 'en' },
      headers: {},
      user: null,
    });
    assert.equal(missingTok.statusCode, 401);

    const wrongTok = await invokeController(ctrl, {
      body: { sessionId, message: 'Follow up', language: 'en' },
      headers: { 'x-session-token': crypto.randomBytes(32).toString('hex') },
      user: null,
    });
    assert.equal(wrongTok.statusCode, 401);
  });
});

describe('Pushkara Mitra Emergency APIs', () => {
  it('GET /api/emergency excludes unverified demo placeholders and provides safetyGuidance', async () => {
    const res = await fetch(`${baseUrl}/api/emergency`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.equal(body.unavailable, true);
    assert.equal(body.verified, false);
    assert.equal(body.isDemoData, false);
    assert.equal(body.isEmergencyDispatch, false);
    assert.equal(body.count, 0);
    assert.deepEqual(body.data, []);
    assert.ok(typeof body.notice === 'string' && body.notice.length > 0);
    assert.ok(typeof body.safetyGuidance === 'string' && body.safetyGuidance.length > 0);

    const badCat = await fetch(`${baseUrl}/api/emergency?category=invalid_category`);
    assert.equal(badCat.status, 400);

    const badLang = await fetch(`${baseUrl}/api/emergency?language=fr`);
    assert.equal(badLang.status, 400);
  });

  it('isolated emergency controller retrieves verified fixtures with source attribution and excludes unverified/demo', async () => {
    const emgCtrl = createEmergencyController({
      loadContacts: () => ({
        loaded: true,
        error: null,
        records: [
          {
            id: 'syn-1',
            service: 'Synthetic Police Desk',
            category: 'police',
            contactNumber: '+00-0000-0001',
            district: 'Synthetic District',
            ghat: 'Synthetic North Ghat',
            language: 'en',
            sourceName: 'Synthetic Police Authority',
            sourceUrl: 'https://example.invalid/police',
            verifiedAt: '2026-01-15T00:00:00.000Z',
            verified: true,
            isDemoData: false,
          },
          {
            id: 'syn-unverified',
            service: 'Unverified Help',
            category: 'ambulance',
            contactNumber: '+00-0000-0002',
            sourceUrl: 'https://example.invalid/only-url',
            verified: true,
            isDemoData: false,
          },
        ],
      }),
    });

    const ok = await invokeController(emgCtrl, { query: { category: 'police', ghat: 'North Ghat' } });
    assert.equal(ok.statusCode, 200);
    assert.equal(ok.body.verified, true);
    assert.equal(ok.body.count, 1);
    assert.equal(ok.body.data[0].sourceName, 'Synthetic Police Authority');

    const excluded = await invokeController(emgCtrl, { query: { category: 'ambulance' } });
    assert.equal(excluded.statusCode, 200);
    assert.equal(excluded.body.unavailable, true);
    assert.equal(excluded.body.count, 0);
  });
});

describe('Pushkara Mitra Authentication, Helpdesk Protection & Models', () => {
  it('protects GET /api/auth/me, GET /api/tickets, and PATCH /api/tickets/:id', async () => {
    const meRes = await fetch(`${baseUrl}/api/auth/me`);
    assert.equal(meRes.status, 401);

    const listTicketsRes = await fetch(`${baseUrl}/api/tickets`);
    assert.equal(listTicketsRes.status, 401);

    const patchTicketRes = await fetch(`${baseUrl}/api/tickets/sample-id`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' }),
    });
    assert.equal(patchTicketRes.status, 401);
  });

  it('validates Mongoose schemas, password hashing, and JWT verification', async () => {
    const hash = await hashPassword('StrongTestPass!2027');
    assert.equal(await verifyPassword('StrongTestPass!2027', hash), true);
    assert.equal(await verifyPassword('WrongPass!2027', hash), false);

    const badUser = new User({ name: 'A', email: 'not-an-email', passwordHash: hash });
    assert.ok(badUser.validateSync());

    const defaultUser = new User({
      name: 'Test Pilgrim',
      email: 'pilgrim@example.invalid',
      passwordHash: hash,
    });
    assert.equal(defaultUser.validateSync(), undefined);
    assert.equal(defaultUser.role, 'pilgrim');
    assert.equal(defaultUser.toJSON().passwordHash, undefined);

    const badFaq = new FAQ({ question: 'Only question' });
    assert.ok(badFaq.validateSync());

    const badConv = new Conversation({ channel: 'sms' });
    assert.ok(badConv.validateSync());

    const badTicket = new HelpdeskTicket({ ticketCode: 'PM-1', question: 'Q', status: 'closed' });
    assert.ok(badTicket.validateSync());

    const syntheticAdmin = {
      _id: new mongoose.Types.ObjectId(),
      name: 'Synthetic Admin',
      email: 'admin@example.invalid',
      passwordHash: hash,
      role: 'admin',
      preferredLanguage: 'en',
      isActive: true,
    };

    const fakeUserModel = {
      findOne({ email }) {
        const match = email === syntheticAdmin.email ? syntheticAdmin : null;
        return {
          select() {
            return { lean: async () => match };
          },
        };
      },
      findById(id) {
        const match = String(id) === String(syntheticAdmin._id) ? syntheticAdmin : null;
        return {
          select() {
            return { lean: async () => match };
          },
        };
      },
    };

    const authCtrl = createAuthController({ User: fakeUserModel, isDatabaseConnected: () => true });
    const authMw = createAuthenticateMiddleware({ User: fakeUserModel, isDatabaseConnected: () => true });

    const loginOk = await invokeController(authCtrl.handleLogin, {
      body: { email: 'admin@example.invalid', password: 'StrongTestPass!2027' },
    });
    assert.equal(loginOk.statusCode, 200);
    assert.equal(loginOk.body.data.user.passwordHash, undefined);
    const token = loginOk.body.data.token;

    const loginBad = await invokeController(authCtrl.handleLogin, {
      body: { email: 'admin@example.invalid', password: 'Wrong' },
    });
    assert.equal(loginBad.statusCode, 401);

    const validReq = { headers: { authorization: `Bearer ${token}` } };
    const mwValid = await invokeMiddleware(authMw, validReq);
    assert.equal(mwValid.nextCalled, true);

    const meOk = await invokeController(authCtrl.handleGetMe, validReq);
    assert.equal(meOk.statusCode, 200);
    assert.equal(meOk.body.data.user.email, 'admin@example.invalid');

    const roleDeny = await invokeMiddleware(requireRole('admin'), {
      user: { authenticated: true, role: 'volunteer' },
    });
    assert.equal(roleDeny.statusCode, 403);

    const expired = signAuthToken(syntheticAdmin, { expiresIn: '-10s' });
    const mwExp = await invokeMiddleware(authMw, { headers: { authorization: `Bearer ${expired}` } });
    assert.equal(mwExp.statusCode, 401);

    const hs512 = jwt.sign({ sub: String(syntheticAdmin._id), role: 'admin' }, TEST_JWT_SECRET, {
      algorithm: 'HS512',
      issuer: 'pushkara-mitra-api',
      expiresIn: '1h',
    });
    const mwAlg = await invokeMiddleware(authMw, { headers: { authorization: `Bearer ${hs512}` } });
    assert.equal(mwAlg.statusCode, 401);
  });

  it('enforces login rate limiting (HTTP 429) after repeated attempts', async () => {
    let saw429 = false;
    for (let i = 0; i < 12; i += 1) {
      const res = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (res.status === 429) {
        saw429 = true;
        break;
      }
    }
    assert.equal(saw429, true);
  });
});
