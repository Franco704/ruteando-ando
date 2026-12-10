// Juego U6: ¿Pasa o no pasa? Reglas revisadas en orden hasta la primera que coincide y "deny by default" al final
// (NIST SP 800-41r1 §4 y §5.2.2). La sintaxis de las líneas imita las ACL de IOS (a verificar en Packet Tracer).
import { azar, elegir, mezclar } from '../nucleo.js';
import { aEntero, aTexto } from './ipv4.js';

// Una dirección de regla: 'any' o { ip, wc } (wildcard: los bits en 1 no se comparan).
export function dirCoincide(d, ip) {
  if (d === 'any') return true;
  const libres = aEntero(d.wc);
  return ((aEntero(ip) & ~libres) >>> 0) === ((aEntero(d.ip) & ~libres) >>> 0);
}

function puertoCoincide(op, puerto) {
  if (!op) return true;
  if (puerto == null) return false;
  return { eq: puerto === op.a, gt: puerto > op.a, lt: puerto < op.a, range: puerto >= op.a && puerto <= op.b }[op.tipo];
}

// Por qué una regla no coincide con el paquete (null si coincide). Regla: { accion, proto?, src, dst?, op? }; sin proto = estándar.
export function falla(r, p) {
  if (r.proto && r.proto !== 'ip' && r.proto !== p.proto) return `el protocolo no es ${r.proto}`;
  if (!dirCoincide(r.src, p.src)) return 'el origen no está en el rango';
  if (r.dst && !dirCoincide(r.dst, p.dst)) return 'el destino no está en el rango';
  if (r.op && !puertoCoincide(r.op, p.dport)) return 'el puerto de destino no coincide';
  return null;
}

// Puro: índice de la primera regla que coincide, o -1 (deny implícito).
export const evaluar = (acl, p) => acl.findIndex((r) => !falla(r, p));

const dirTexto = (d) => (d === 'any' ? 'any' : d.wc === '0.0.0.0' ? `host ${d.ip}` : `${d.ip} ${d.wc}`);
const opTexto = (op) => (!op ? '' : op.tipo === 'range' ? ` range ${op.a} ${op.b}` : ` ${op.tipo} ${op.a}`);
export const lineaTexto = (r, n) => (r.proto
  ? `access-list ${n} ${r.accion} ${r.proto} ${dirTexto(r.src)} ${dirTexto(r.dst)}${opTexto(r.op)}`
  : `access-list ${n} ${r.accion} ${dirTexto(r.src)}`);

const SERVICIOS = [['tcp', 80, 'HTTP'], ['tcp', 443, 'HTTPS'], ['tcp', 22, 'SSH'], ['udp', 53, 'DNS'], ['tcp', 25, 'SMTP'], ['icmp', null, 'ping']];
const SERVIDORES = ['10.0.50.10', '10.0.50.20', '10.0.60.5'];
const bloque = (ip, wc) => ({ ip: aTexto((aEntero(ip) & ~aEntero(wc)) >>> 0), wc });

// Variantes de una dirección: unas contienen a ip y otras no.
function variantesDir(ip, nivel) {
  const [a, b, c] = ip.split('.').map(Number);
  const otra = `${a}.${b}.${(c + 1 + azar(5)) % 256}.${1 + azar(254)}`;
  const v = [bloque(ip, '0.0.0.255'), bloque(otra, '0.0.0.255'), { ip, wc: '0.0.0.0' }, { ip: otra, wc: '0.0.0.0' }, 'any'];
  if (nivel === 'dificil') {
    const wc = elegir(['0.0.0.15', '0.0.0.31', '0.0.0.63', '0.0.1.255', '0.0.3.255']);
    const vecino = aTexto((aEntero(bloque(ip, wc).ip) + aEntero(wc) + 1) >>> 0); // el bloque de al lado
    v.push(bloque(ip, wc), bloque(vecino, wc), bloque(ip, wc));
  }
  return v;
}

function variantesPuerto(p, nivel) {
  if (p.proto === 'icmp') return [null];
  const otro = elegir(SERVICIOS.filter((s) => s[1] && s[1] !== p.dport))[1];
  const v = [null, { tipo: 'eq', a: p.dport }, { tipo: 'eq', a: otro }];
  if (nivel === 'dificil') v.push({ tipo: 'gt', a: elegir([21, 79, 442, 1023]) }, { tipo: 'lt', a: elegir([23, 81, 1024]) }, { tipo: 'range', a: elegir([20, 50, 400]), b: elegir([60, 450, 1023]) });
  return v;
}

function paquete() {
  const [proto, dport, nombre] = elegir(SERVICIOS);
  return { proto, dport, nombre, src: `192.168.${elegir([10, 20, 30])}.${1 + azar(254)}`, dst: elegir(SERVIDORES) };
}

export function armar(nivel) {
  const p = paquete(), n = 3 + azar(2);
  const acl = Array.from({ length: n }, () => {
    const accion = azar(2) ? 'permit' : 'deny';
    const src = elegir(variantesDir(p.src, nivel));
    if (nivel === 'facil') return { accion, src };
    const proto = elegir(['ip', p.proto, p.proto, p.proto === 'tcp' ? 'udp' : 'tcp']);
    const op = proto === 'tcp' || proto === 'udp' ? elegir(variantesPuerto({ ...p, proto }, nivel)) : null;
    return { accion, proto, src, dst: elegir(variantesDir(p.dst, 'medio')), op };
  });
  return { p, acl, numero: nivel === 'facil' ? 10 : 110 };
}

function generar(nivel) {
  const { p, acl, numero } = armar(nivel), i = evaluar(acl, p);
  const opciones = [...acl.map((r, k) => `Línea ${k + 1} (${r.accion}): ${r.accion === 'permit' ? 'pasa' : 'se descarta'}`), 'Ninguna coincide: se descarta por el deny implícito'];
  const correcta = i < 0 ? acl.length : i;
  const paqueteTxt = nivel === 'facil' ? `con origen <code>${p.src}</code>` : `${p.nombre} (${p.proto}${p.dport ? `, puerto de destino ${p.dport}` : ''}) de <code>${p.src}</code> a <code>${p.dst}</code>`;
  const razones = acl.slice(0, i < 0 ? acl.length : i + 1).map((r, k) => `<li>Línea ${k + 1}: ${falla(r, p) ? `no coincide (${falla(r, p)})` : `<strong>coincide</strong>: ${r.accion}, y no se mira nada más`}.</li>`).join('');
  return {
    html: `<p>Entra un paquete ${paqueteTxt}. La ACL aplicada es:</p><pre>${acl.map((r) => lineaTexto(r, numero)).join('\n')}</pre><p>¿Qué pasa con el paquete y qué línea lo decide?</p>`,
    opciones, correcta,
    explicacion: `<ol>${razones}</ol>${i < 0 ? '<p>Ninguna línea coincide: al final de toda ACL hay un deny implícito que no se ve.</p>' : ''}<p>La wildcard marca con 1 los bits que no se comparan: <code>0.0.0.255</code> deja libre el último octeto y <code>0.0.0.0</code> (o <code>host</code>) exige la dirección exacta.</p>`,
  };
}

export const aclJuego = {
  id: 'acl-pasa',
  titulo: '¿Pasa o no pasa?',
  intro: 'Una ACL se lee de arriba hacia abajo y la primera línea que coincide decide; si ninguna coincide, el paquete se descarta. En fácil, ACL estándar (solo origen); en medio, extendida con protocolo y puertos; en difícil, wildcards que no caen en el octeto y rangos de puertos.',
  niveles: [{ id: 'facil', nombre: 'Fácil: estándar' }, { id: 'medio', nombre: 'Medio: extendida' }, { id: 'dificil', nombre: 'Difícil: wildcards raras' }],
  generar,
};
