// Minimal Vertex AI proxy for browser safety
// DO NOT expose your Google API key in the browser. This server holds it.
// Usage: node server/index.js (or npm run server)

/* eslint-env node */
/* global process */
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables from root .env and server/.env.local if present
dotenv.config();
try {
  const __filename = fileURLToPath(import.meta.url);
  const __dirname = path.dirname(__filename);
  const serverEnv = path.resolve(__dirname, '.env.local');
  dotenv.config({ path: serverEnv });
} catch { /* ignore */ }

const app = express();
const ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({ origin: ORIGIN, credentials: true }));
app.use(express.json({ limit: '2mb' }));

const PORT = process.env.PORT || 8787;
const VERTEX_API_KEY = process.env.VERTEX_API_KEY; // API key from Google AI Studio (used with generativelanguage.googleapis.com)
const PROJECT_ID = process.env.VERTEX_PROJECT_ID; // For Vertex routes that require project scoping (not used with simple key auth)
const LOCATION = process.env.VERTEX_LOCATION || 'us-central1';
// Free-mode guardrails
const FREE_MODE = (process.env.FREE_MODE === '1' || process.env.FREE_MODE === 'true');
// Default to a free/low-cost model; you can override via env, but we will enforce if FREE_MODE is on
const DEFAULT_MODEL = 'gemini-2.5-flash-lite';
const ENV_MODEL = process.env.VERTEX_MODEL || DEFAULT_MODEL;
const FREE_ALLOWED_MODELS = new Set([
  'gemini-2.5-flash-lite',
  'gemini-1.5-flash-8b',
  'gemini-1.5-flash-8b-latest'
]);
const MODEL = FREE_MODE ? (FREE_ALLOWED_MODELS.has(ENV_MODEL) ? ENV_MODEL : DEFAULT_MODEL) : ENV_MODEL;

// ---------------- Google Calendar OAuth (optional) ----------------
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`; // server base URL
const GCAL_REDIRECT = process.env.GOOGLE_REDIRECT_URI || `${BASE_URL}/api/gcal/auth/callback`;
const tokenStore = new Map(); // sid -> { access_token, refresh_token, expiry }

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const out = {};
  header.split(';').forEach(kv => {
    const i = kv.indexOf('=');
    if (i > -1) out[kv.slice(0, i).trim()] = decodeURIComponent(kv.slice(i + 1).trim());
  });
  return out;
}

function getSid(req, res) {
  const cookies = parseCookies(req);
  let sid = cookies.gcal_sid;
  if (!sid) {
    sid = crypto.randomBytes(16).toString('hex');
    const attrs = [
      `gcal_sid=${encodeURIComponent(sid)}`,
      'Path=/',
      'HttpOnly',
      'SameSite=Lax'
    ];
    res.setHeader('Set-Cookie', attrs.join('; '));
  }
  return sid;
}

async function exchangeCodeForTokens(code) {
  const body = new URLSearchParams({
    code,
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    redirect_uri: GCAL_REDIRECT,
    grant_type: 'authorization_code'
  });
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  if (!r.ok) throw new Error(`Token exchange failed: ${r.status} ${await r.text()}`);
  return r.json();
}

async function refreshAccessToken(refresh_token) {
  const body = new URLSearchParams({
    refresh_token,
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    grant_type: 'refresh_token'
  });
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  if (!r.ok) throw new Error(`Refresh failed: ${r.status} ${await r.text()}`);
  return r.json();
}

app.get('/api/gcal/auth/start', (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    return res.status(500).json({ error: 'Server missing GOOGLE_CLIENT_ID/SECRET' });
  }
  const sid = getSid(req, res);
  const state = sid; // simple state link to our session id
  const scope = encodeURIComponent('https://www.googleapis.com/auth/calendar.readonly');
  const redirect_uri = encodeURIComponent(GCAL_REDIRECT);
  const url = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${GOOGLE_CLIENT_ID}`+
              `&redirect_uri=${redirect_uri}&response_type=code&scope=${scope}`+
              `&access_type=offline&include_granted_scopes=true&prompt=consent&state=${state}`;
  res.redirect(url);
});

app.get('/api/gcal/auth/callback', async (req, res) => {
  try {
    const { code, state } = req.query;
    if (!code || !state) return res.status(400).send('Missing code/state');
    const tokens = await exchangeCodeForTokens(code);
    const now = Date.now();
    tokenStore.set(state, {
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token,
      expiry: tokens.expires_in ? now + tokens.expires_in * 1000 : now + 3300 * 1000
    });
    res.send('<html><body><script>window.close && window.close();</script><p>Connected. You can close this window.</p></body></html>');
  } catch (e) {
    console.error('OAuth callback error', e);
    res.status(500).send('OAuth error');
  }
});

app.get('/api/gcal/status', (req, res) => {
  const sid = getSid(req, res);
  const has = tokenStore.has(sid);
  res.json({ connected: has });
});

app.get('/api/gcal/events', async (req, res) => {
  try {
    const sid = getSid(req, res);
    const sess = tokenStore.get(sid);
    if (!sess) return res.status(401).json({ error: 'Not connected' });
    let { access_token, refresh_token, expiry } = sess;
    const now = Date.now();
    if (!access_token || now >= (expiry - 30000)) { // refresh 30s early
      const refreshed = await refreshAccessToken(refresh_token);
      access_token = refreshed.access_token;
      expiry = now + (refreshed.expires_in ? refreshed.expires_in * 1000 : 3300 * 1000);
      tokenStore.set(sid, { access_token, refresh_token, expiry });
    }
    const params = new URLSearchParams({ singleEvents: 'true', orderBy: 'startTime', maxResults: String(req.query.maxResults || 12) });
    const nowIso = new Date().toISOString();
    params.set('timeMin', req.query.timeMin || nowIso);
    params.set('timeMax', req.query.timeMax || new Date(Date.now() + 1000*60*60*24*120).toISOString());
    if (req.query.q) params.set('q', req.query.q);
    const calendarId = req.query.calendarId || 'primary';
    const url = `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`;
    const r = await fetch(url, { headers: { Authorization: `Bearer ${access_token}` } });
    if (!r.ok) {
      const text = await r.text();
      return res.status(r.status).json({ error: text });
    }
    const json = await r.json();
    res.json(json);
  } catch (e) {
    console.error('gcal events error', e);
    res.status(500).json({ error: e.message || 'Unknown error' });
  }
});

// Endpoint compatible with our frontend aiClient proxy
app.post('/api/vertex/generate', async (req, res) => {
  try {
    const { prompt, systemInstruction, options } = req.body || {};
    if (!VERTEX_API_KEY) {
      return res.status(500).json({ error: 'Server missing VERTEX_API_KEY' });
    }
    if (!prompt || typeof prompt !== 'string') {
      return res.status(400).json({ error: 'Missing prompt' });
    }
    // Enforce free/low-cost usage in FREE_MODE
    let temperature = options?.temperature ?? 0.7;
    let topP = options?.topP ?? 0.9;
    let topK = options?.topK ?? 40;
    let maxOutputTokens = options?.maxOutputTokens ?? 640;
    if (FREE_MODE) {
      maxOutputTokens = Math.min(maxOutputTokens, 640);
      temperature = Math.min(temperature, 0.9);
    }

    // Use the public Generative Language API endpoint with API key (works under Vertex AI Studio API)
    // If you later switch to service account OAuth, replace with oauth2 token and projects/locations endpoints.
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${encodeURIComponent(VERTEX_API_KEY)}`;

    const parts = [];
    if (systemInstruction) {
      parts.push({ text: `[SYSTEM] ${systemInstruction}\n` });
    }
    parts.push({ text: prompt });

    const body = {
      contents: [ { role: 'user', parts } ],
      generationConfig: {
        temperature,
        topP,
        topK,
        maxOutputTokens
      }
    };

    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!r.ok) {
      const text = await r.text();
      return res.status(r.status).json({ error: text });
    }
    const data = await r.json();
    const candidate = data.candidates?.[0];
    const text = candidate?.content?.parts?.map(p => p.text).join('\n') || '';
    res.json({ text, model: MODEL });
  } catch (e) {
    console.error('Vertex proxy error', e);
    res.status(500).json({ error: e.message || 'Unknown error' });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`[vertex-proxy] listening on http://localhost:${PORT}`);
});
