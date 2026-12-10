// Utilidades que usan todas las vistas, el motor de estudio y los juegos.
export const $ = (s, el = document) => el.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export const azar = (n) => Math.floor(Math.random() * n);
export const elegir = (a) => a[azar(a.length)];
export const mezclar = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = azar(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const irA = (el) => el?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

// localStorage puede no existir (modo privado, tests en Node): entonces se guarda solo en memoria.
const memoria = new Map();
export const almacen = {
  leer(k, def) { try { const v = globalThis.localStorage?.getItem(k); return v == null ? (memoria.has(k) ? memoria.get(k) : def) : JSON.parse(v); } catch { return def; } },
  guardar(k, v) { memoria.set(k, v); try { globalThis.localStorage?.setItem(k, JSON.stringify(v)); } catch {} },
};
