import { SUPABASE_URL, SUPABASE_API_KEY, STORAGE_BUCKET } from '../config.js';

const SESSION_KEY = 'aracs_sb_session';
let session = readStoredSession();
const authListeners = new Set();

function readStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function persistSession(next) {
  session = next;
  try {
    if (next) localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else localStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
  authListeners.forEach((fn) => fn(session?.user || null));
}

export class ApiError extends Error {
  constructor(status, code, message, details) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function parseError(status, body) {
  const obj = typeof body === 'object' && body ? body : {};
  const code = obj.code || (status === 401 ? 'UNAUTHORIZED' : status === 403 ? 'FORBIDDEN' : status === 404 ? 'NOT_FOUND' : status === 409 ? 'CONFLICT' : 'INTERNAL_ERROR');
  const message = obj.msg || obj.message || obj.error_description || obj.error || `Request failed (${status})`;
  return new ApiError(status, String(code), typeof message === 'string' ? message : JSON.stringify(message), obj);
}

async function request(url, { method = 'GET', headers = {}, body, raw = false } = {}) {
  let res;
  try {
    res = await fetch(url, { method, headers, body });
  } catch {
    throw new ApiError(0, 'NETWORK_ERROR', 'Unable to reach Supabase. Check your connection and try again.');
  }
  if (!res.ok) {
    let payload;
    try { payload = await res.json(); } catch { payload = await res.text().catch(() => ''); }
    throw parseError(res.status, payload);
  }
  if (raw) return res;
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return res.json();
  return res.text();
}

function authHeaders(extra = {}) {
  const token = session?.access_token || SUPABASE_API_KEY;
  return {
    apikey: SUPABASE_API_KEY,
    Authorization: `Bearer ${token}`,
    ...extra,
  };
}

function buildQuery(params = {}) {
  const qs = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) value.forEach((v) => qs.append(key, String(v)));
    else qs.set(key, String(value));
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export async function ingestAuthFragment(hash = location.hash) {
  const fragment = String(hash).split('#').slice(2).join('#') || String(hash).replace(/^#/, '');
  const params = new URLSearchParams(fragment);
  const accessToken = params.get('access_token');
  if (!accessToken) return false;
  const user = await request(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { apikey: SUPABASE_API_KEY, Authorization: `Bearer ${accessToken}` },
  });
  persistSession({
    access_token: accessToken,
    refresh_token: params.get('refresh_token'),
    token_type: 'bearer',
    expires_in: Number(params.get('expires_in') || 3600),
    expires_at: Math.floor(Date.now() / 1000) + Number(params.get('expires_in') || 3600),
    user,
  });
  location.replace(`${location.pathname}${location.search}#/verify-email`);
  return true;
}

export function getSession() { return session; }
export function getAccessToken() { return session?.access_token || null; }
export function getUser() { return session?.user || null; }
export function onAuthChange(fn) {
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}

// ---------- Auth (GoTrue) ----------
export const auth = {
  async signUp({ email, password, fullName, phone, locale = 'ar' }) {
    const data = await request(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        email, password,
        data: { full_name: fullName, phone: phone || null, locale },
        email_redirect_to: `${'https://aracs.github.io/NewYear/'}#/verify-email`,
      }),
    });
    if (data.access_token) persistSession(data);
    return data;
  },

  async signIn({ email, password }) {
    const data = await request(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ email, password }),
    });
    persistSession(data);
    return data;
  },

  async signOut() {
    try {
      await request(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: authHeaders(),
      });
    } catch { /* ignore */ }
    persistSession(null);
  },

  async refresh() {
    if (!session?.refresh_token) return null;
    const data = await request(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    persistSession(data);
    return data;
  },

  async ensureValidSession() {
    if (!session?.access_token) return null;
    const expiresAt = session.expires_at || 0;
    if (expiresAt - Math.floor(Date.now() / 1000) < 60) {
      try { await this.refresh(); } catch { persistSession(null); }
    }
    return session;
  },

  async getUser() {
    await this.ensureValidSession();
    if (!session?.access_token) return null;
    const data = await request(`${SUPABASE_URL}/auth/v1/user`, { headers: authHeaders() });
    if (session) {
      session.user = data;
      persistSession(session);
    }
    return data;
  },

  async recover(email) {
    return request(`${SUPABASE_URL}/auth/v1/recover`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ email }),
    });
  },

  async updateUser(patch) {
    const data = await request(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(patch),
    });
    if (session) { session.user = data; persistSession(session); }
    return data;
  },

  async verifyEmail(token, type = 'signup') {
    return request(`${SUPABASE_URL}/auth/v1/verify${buildQuery({ token, type })}`, {
      headers: authHeaders(),
    }).catch(async () => {
      return request(`${SUPABASE_URL}/auth/v1/verify`, {
        method: 'POST',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ token, type }),
      });
    });
  },
};

// ---------- PostgREST ----------
export const db = {
  select(table, { select = '*', filters = {}, order, limit, offset, single = false, head = false } = {}) {
    const params = { select, ...filters };
    if (order) params.order = order;
    if (limit !== undefined) params.limit = limit;
    if (offset !== undefined) params.offset = offset;
    const headers = authHeaders(head ? { Prefer: 'count=exact' } : {});
    const res = request(`${SUPABASE_URL}/rest/v1/${table}${buildQuery(params)}`, {
      headers,
      raw: true,
    });
    if (head) return res.then((r) => ({ count: Number(r.headers.get('content-range')?.split('/')[1] || 0) }));
    return res.then(async (r) => {
      if (!r.ok) throw parseError(r.status, await r.json().catch(() => ''));
      if (r.status === 204) return single ? null : [];
      const data = await r.json();
      return single ? (data[0] ?? null) : data;
    });
  },

  insert(table, rows, { select = '*' } = {}) {
    return request(`${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(select)}`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify(rows),
    });
  },

  upsert(table, rows, { onConflict, select = '*' } = {}) {
    return request(`${SUPABASE_URL}/rest/v1/${table}?select=${encodeURIComponent(select)}`, {
      method: 'POST',
      headers: authHeaders({
        'Content-Type': 'application/json',
        Prefer: `resolution=merge-duplicates,return=representation${onConflict ? `,on_conflict=${onConflict}` : ''}`,
      }),
      body: JSON.stringify(rows),
    });
  },

  update(table, patch, filters = {}, { select = '*' } = {}) {
    return request(`${SUPABASE_URL}/rest/v1/${table}${buildQuery({ ...filters, select })}`, {
      method: 'PATCH',
      headers: authHeaders({ 'Content-Type': 'application/json', Prefer: 'return=representation' }),
      body: JSON.stringify(patch),
    });
  },

  remove(table, filters = {}) {
    return request(`${SUPABASE_URL}/rest/v1/${table}${buildQuery(filters)}`, {
      method: 'DELETE',
      headers: authHeaders({ Prefer: 'return=representation' }),
    });
  },

  rpc(name, args = {}) {
    return request(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(args),
    });
  },
};

// ---------- Storage ----------
export const storage = {
  objectPath(key) {
    return `${STORAGE_BUCKET}/private/${String(key).replace(/^\/+/, '')}`;
  },

  async upload(key, file, contentType) {
    const path = this.objectPath(key);
    const buffer = await file.arrayBuffer();
    return request(`${SUPABASE_URL}/storage/v1/object/${path}`, {
      method: 'POST',
      headers: authHeaders({
        'Content-Type': contentType || file.type || 'application/octet-stream',
        'x-upsert': 'false',
      }),
      body: buffer,
    });
  },

  async signedUrl(key, expiresIn = 60) {
    const path = String(key).replace(/^\/+/, '');
    const data = await request(`${SUPABASE_URL}/storage/v1/object/sign/${STORAGE_BUCKET}/${path}`, {
      method: 'POST',
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ expiresIn }),
    });
    return `${SUPABASE_URL}/storage/v1${data.signedURL}`;
  },

  authenticatedUrl(key) {
    const path = String(key).replace(/^\/+/, '');
    return `${SUPABASE_URL}/storage/v1/object/authenticated/${STORAGE_BUCKET}/${path}`;
  },

  async download(key) {
    const path = this.objectPath(key);
    return request(`${SUPABASE_URL}/storage/v1/object/${path}`, { headers: authHeaders(), raw: true });
  },
};
