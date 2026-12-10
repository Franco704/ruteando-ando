// Aritmética IPv4 de la unidad 1. Las direcciones van como enteros sin signo de 32 bits.
export const aEntero = (ip) => ip.split('.').reduce((n, o) => n * 256 + Number(o), 0);
export const aTexto = (n) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export const mascara = (p) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);

// shortcut: solo prefijos de 0 a 30; /31 y /32 (sin red ni broadcast) no tienen fuente en la carpeta.
export function subred(ip, p) {
  const m = mascara(p), red = (aEntero(ip) & m) >>> 0, bc = (red | ~m) >>> 0;
  return { red: aTexto(red), broadcast: aTexto(bc), mascara: aTexto(m), primero: aTexto(red + 1), ultimo: aTexto(bc - 1), hosts: 2 ** (32 - p) - 2 };
}
