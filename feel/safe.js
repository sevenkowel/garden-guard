// 试手感：绝不碰孩子的存档。存储换成只在内存里的一份，关掉就没；除了拿图和声音，别的请求一律不发
(() => { const m = new Map(); const mem = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, clear: () => m.clear(), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size; } };
  for (const k of ['localStorage', 'sessionStorage']) Object.defineProperty(window, k, { value: mem, configurable: true });
  const f0 = window.fetch.bind(window); window.fetch = (u, o) => { const s = String(u?.url || u); if (/\/api\//.test(s) || (o?.method && o.method !== 'GET')) return Promise.reject(new Error('试手感不联网')); return f0(u, o); }; navigator.sendBeacon = () => false; })();
