/**
 * AX BARBEARIA · CLIENTE DO SUPABASE
 * Fala com a API do Supabase por fetch (sem biblioteca e sem CDN):
 *   - PostgREST (/rest/v1): tabelas e funções (RPC)
 *   - GoTrue (/auth/v1): login do barbeiro
 * Só funciona quando AX_CONFIG.supabase tem url e anonKey.
 */
window.AXSupabase = (() => {
  const cfg = window.AX_CONFIG.supabase || {};
  const enabled = !!(cfg.url && cfg.anonKey);
  const base = (cfg.url || '').replace(/\/+$/, '');
  const SESSION_KEY = 'ax_sb_session';

  /* ---------- Sessão do barbeiro (guardada no aparelho) ---------- */
  const loadSession = () => { try { return JSON.parse(localStorage.getItem(SESSION_KEY)); } catch { return null; } };
  const storeSession = s => {
    try { s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY); } catch { /* sem armazenamento */ }
  };
  let session = loadSession();

  /** Extrai a mensagem de erro do Supabase. */
  async function fail(res) {
    let body = {};
    try { body = await res.json(); } catch { /* corpo vazio */ }
    const error = new Error(body.message || body.msg || body.error_description || body.error || `Erro ${res.status}`);
    error.status = res.status;
    error.code = body.code;
    throw error;
  }

  /** Renova o login perto do vencimento (o token dura cerca de 1 hora). */
  async function freshToken() {
    if (!session) return cfg.anonKey;
    if (session.expires_at - Date.now() / 1000 < 60) {
      const res = await fetch(`${base}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if (!res.ok) { session = null; storeSession(null); return cfg.anonKey; }
      session = await res.json();
      storeSession(session);
    }
    return session.access_token;
  }

  async function call(path, { method = 'GET', body, headers = {} } = {}) {
    const token = await freshToken();
    const h = { apikey: cfg.anonKey, 'Content-Type': 'application/json', ...headers };
    // Chaves novas ("sb_publishable_...") não são JWT e vão só no cabeçalho apikey
    if (token !== cfg.anonKey || cfg.anonKey.startsWith('eyJ')) h.Authorization = `Bearer ${token}`;
    const res = await fetch(base + path, { method, body: body === undefined ? undefined : JSON.stringify(body), headers: h });
    if (!res.ok) await fail(res);
    return res.status === 204 ? null : res.json().catch(() => null);
  }

  /** Monta "?col=eq.valor&order=col" a partir de um objeto. */
  const query = params => {
    const q = new URLSearchParams();
    Object.entries(params || {}).forEach(([k, v]) => q.append(k, v));
    const text = q.toString();
    return text ? `?${text}` : '';
  };

  return {
    enabled,
    hasSession: () => !!session,

    select: (table, params = {}) => call(`/rest/v1/${table}${query({ select: '*', ...params })}`),
    /** Insere ou atualiza linhas (pela chave informada em onConflict). */
    upsert: (table, rows, onConflict) => call(`/rest/v1/${table}${query(onConflict ? { on_conflict: onConflict } : {})}`,
      { method: 'POST', body: rows, headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }),
    remove: (table, filters) => call(`/rest/v1/${table}${query(filters)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } }),
    rpc: (name, args) => call(`/rest/v1/rpc/${name}`, { method: 'POST', body: args || {} }),

    async signIn(email, password) {
      const res = await fetch(`${base}/auth/v1/token?grant_type=password`, {
        method: 'POST', headers: { apikey: cfg.anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password })
      });
      if (!res.ok) await fail(res);
      session = await res.json();
      storeSession(session);
    },
    signOut() { session = null; storeSession(null); },
    async changePassword(password) {
      const res = await fetch(`${base}/auth/v1/user`, {
        method: 'PUT', headers: { apikey: cfg.anonKey, Authorization: `Bearer ${await freshToken()}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ password })
      });
      if (!res.ok) await fail(res);
    }
  };
})();
