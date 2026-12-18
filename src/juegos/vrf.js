// Juego U10: ¿Por dónde sale en esta VRF? RFC 4364 §3.1: el destino de un paquete se busca solo en la VRF asociada a la
// interfaz por la que entró; sin VRF, en la tabla global. Dentro de la tabla, longest prefix match (RFC 1812, juego de la U3).
import { azar, elegir, mezclar } from '../nucleo.js';
import { lpm } from './ruteo.js';

// Puro. router: { vrfDe: { interfaz: vrf }, tablas: { vrf: [{ red, p, salto }] } }. Devuelve { vrf, ruta } (ruta null = descarta).
export function buscar(router, entrada, ip) {
  const vrf = router.vrfDe[entrada] ?? 'global';
  return { vrf, ruta: lpm(router.tablas[vrf] ?? [], ip) };
}

const DESCARTA = 'Se descarta: no hay ruta en esa tabla';

export function armar(nivel) {
  const comun = elegir(['10.0.0.0', '192.168.1.0', '172.16.10.0']);
  const pre = comun.split('.').slice(0, 3).join('.');
  const vrfDe = { eth1: 'CAJAS', eth2: 'INVITADOS', eth3: 'CAJAS' };
  const tablas = {
    CAJAS: [{ red: comun, p: 24, salto: 'eth1' }, { red: '10.50.0.0', p: 16, salto: 'eth3' }],
    INVITADOS: [{ red: comun, p: 24, salto: 'eth2' }],
    global: [{ red: '0.0.0.0', p: 0, salto: 'eth0' }, { red: '10.0.0.0', p: 8, salto: 'eth4' }],
  };
  if (nivel !== 'facil') tablas.INVITADOS.push({ red: '0.0.0.0', p: 0, salto: 'eth0' }); // los invitados salen a Internet
  if (nivel === 'dificil') {
    tablas.CAJAS.push({ red: '10.99.0.53', p: 32, salto: 'eth4' }, { red: '10.99.0.0', p: 16, salto: 'eth3' }); // DNS común, filtrado a propósito
    vrfDe.eth4 = 'SERVICIOS';
    tablas.SERVICIOS = [{ red: '10.99.0.0', p: 16, salto: 'eth4' }];
  }
  const entradas = nivel === 'facil' ? ['eth1', 'eth2'] : nivel === 'medio' ? ['eth1', 'eth2', 'eth0'] : ['eth1', 'eth2', 'eth0', 'eth4'];
  const destinos = [`${pre}.${1 + azar(254)}`, `10.50.${azar(256)}.${1 + azar(254)}`, `8.8.${azar(256)}.${1 + azar(254)}`];
  if (nivel === 'dificil') destinos.push('10.99.0.53', `10.99.${1 + azar(254)}.${1 + azar(254)}`);
  return { router: { vrfDe, tablas }, entrada: elegir(entradas), ip: elegir(nivel === 'facil' ? destinos.slice(0, 2) : destinos) };
}

function generar(nivel) {
  const { router, entrada, ip } = armar(nivel), { vrf, ruta } = buscar(router, entrada, ip);
  const asoc = ['eth0', 'eth1', 'eth2', 'eth3', 'eth4'].map((i) => `<tr><td>${i}</td><td>${router.vrfDe[i] ?? '(global)'}</td></tr>`).join('');
  const tablas = Object.entries(router.tablas).map(([n, t]) => `<h4>VRF ${n === 'global' ? 'global (sin VRF)' : n}</h4><pre>${t.map((r) => `${r.red}/${r.p}`.padEnd(18) + `→ ${r.salto}`).join('\n')}</pre>`).join('');
  const salidas = [...new Set(Object.values(router.tablas).flat().map((r) => r.salto))].sort();
  const ok = ruta ? `Sale por ${ruta.salto}` : DESCARTA;
  const opciones = mezclar([...salidas.map((s) => `Sale por ${s}`), DESCARTA]);
  const otra = Object.entries(router.tablas).filter(([n]) => n !== vrf).map(([n, t]) => [n, lpm(t, ip)]).filter(([, r]) => r);
  return {
    html: `<p>Un paquete con destino <strong>${ip}</strong> entra al router por <strong>${entrada}</strong>.</p>
<div class="table-wrap"><table><tr><th>Interfaz</th><th>VRF</th></tr>${asoc}</table></div>${tablas}<p>¿Por dónde sale?</p>`,
    opciones, correcta: opciones.indexOf(ok),
    explicacion: `<p>${entrada} pertenece a la VRF ${vrf === 'global' ? 'global (no tiene VRF)' : vrf}: el destino se busca <strong>solo</strong> en esa tabla. ${ruta ? `Ahí, la ruta más específica que contiene a ${ip} es ${ruta.red}/${ruta.p}: sale por ${ruta.salto}.` : `Ahí no hay ninguna ruta que contenga a ${ip}: se descarta.`}</p>${otra.length ? `<p>Las otras tablas no cuentan: ${otra.map(([n, r]) => `en ${n} habría salido por ${r.salto}`).join('; ')}.</p>` : ''}`,
  };
}

export const vrfJuego = {
  id: 'vrf',
  titulo: '¿Por dónde sale en esta VRF?',
  intro: 'El mismo destino puede salir por lugares distintos según por dónde entró el paquete: el router busca solo en la tabla de la VRF de la interfaz de entrada. En fácil hay dos clientes con la misma red; en medio se suman la tabla global y una ruta por defecto; en difícil, una ruta que se pasó a propósito de una VRF a otra.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
