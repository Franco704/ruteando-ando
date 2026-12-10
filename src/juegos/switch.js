// Juego U2: el switch que aprende. Algoritmo de aprendizaje de CNP3 (Ethernet Switches) con una tabla por VLAN
// (CNP3, Virtual LANs): aprende el origen, reenvía al puerto conocido o inunda dentro de la VLAN.
import { azar, elegir, mezclar } from '../nucleo.js';

export const BROADCAST = 'todos';

// Puro. tabla: { 'vlan:mac': puerto }. puertos: { n: vlan }. Devuelve la tabla nueva y los puertos de salida.
export function procesar(tabla, { src, dst, puerto }, puertos) {
  const v = puertos[puerto], t = { ...tabla, [`${v}:${src}`]: puerto };
  const conocido = dst !== BROADCAST && t[`${v}:${dst}`];
  const salida = conocido ? [conocido] : Object.keys(puertos).map(Number).filter((p) => p !== puerto && puertos[p] === v);
  return { tabla: t, salida };
}

const lista = (ps) => (ps.length === 0 ? 'Por ninguno' : ps.length === 1 ? `Solo por el ${ps[0]}` : `Por ${ps.slice(0, -1).join(', ')} y ${ps.at(-1)}`);
const nombre = (d) => (d === BROADCAST ? 'broadcast (ff:ff:ff:ff:ff:ff)' : d);

export function generar(nivel) {
  const n = nivel === 'facil' ? 4 : 6;
  const vlans = nivel === 'dificil';
  const puertos = Object.fromEntries(Array.from({ length: n }, (_, i) => [i + 1, vlans ? (i < 3 ? 10 : 20) : 1]));
  const hosts = 'ABCDEF'.slice(0, n).split('');
  const enPuerto = Object.fromEntries(hosts.map((h, i) => [h, i + 1]));
  const trama = () => {
    const src = elegir(hosts);
    const mismos = hosts.filter((h) => h !== src && (!vlans || puertos[enPuerto[h]] === puertos[enPuerto[src]]));
    return { src, dst: azar(5) === 0 ? BROADCAST : elegir(mismos), puerto: enPuerto[src] };
  };
  const previas = Array.from({ length: nivel === 'facil' ? 1 + azar(2) : 3 + azar(3) }, trama);
  let tabla = {};
  for (const t of previas) tabla = procesar(tabla, t, puertos).tabla;
  const q = trama(), { salida } = procesar(tabla, q, puertos);

  const todos = Object.keys(puertos).map(Number);
  const vlanQ = todos.filter((p) => puertos[p] === puertos[q.puerto] && p !== q.puerto);
  const malos = [todos.filter((p) => p !== q.puerto), vlanQ, todos, q.dst === BROADCAST ? [] : [enPuerto[q.dst]], [q.puerto], []];
  const textos = [...new Set(malos.map(lista))].filter((t) => t !== lista(salida));
  const opciones = mezclar([lista(salida), ...mezclar(textos).slice(0, 3)]);
  const fila = (t, i) => `<tr><td>${i}</td><td>${t.puerto}</td><td>${t.src}</td><td>${nombre(t.dst)}</td></tr>`;
  const entradas = Object.entries(tabla).map(([k, p]) => { const [v, m] = k.split(':'); return `${m} → ${p}${vlans ? ` (VLAN ${v})` : ''}`; });
  const conocido = q.dst !== BROADCAST && tabla[`${puertos[q.puerto]}:${q.dst}`];
  return {
    html: `<p>Un switch de ${n} puertos acaba de arrancar, con la tabla MAC vacía. ${hosts.map((h) => `${h} está en el ${enPuerto[h]}`).join(', ')}.${vlans ? ' Los puertos 1 a 3 son de la VLAN 10 y los 4 a 6 de la VLAN 20.' : ''}</p>
      <div class="table-wrap"><table><thead><tr><th>Trama</th><th>Entra por</th><th>Origen</th><th>Destino</th></tr></thead>
      <tbody>${previas.map((t, i) => fila(t, i + 1)).join('')}<tr><td><strong>${previas.length + 1}</strong></td><td><strong>${q.puerto}</strong></td><td><strong>${q.src}</strong></td><td><strong>${nombre(q.dst)}</strong></td></tr></tbody></table></div>
      <p><strong>¿Por qué puertos sale la trama ${previas.length + 1}?</strong></p>`,
    opciones, correcta: opciones.indexOf(lista(salida)),
    explicacion: `<p>Antes de la trama ${previas.length + 1}, la tabla tiene: ${entradas.join(' · ') || 'nada'}.</p>
      <p>${q.dst === BROADCAST ? `Es un broadcast: se inunda por todos los puertos${vlans ? ` de la VLAN ${puertos[q.puerto]}` : ''} menos el de entrada.`
        : conocido ? `${q.dst} ya está en la tabla${vlans ? ` de la VLAN ${puertos[q.puerto]}` : ''}, en el puerto ${conocido}: sale solo por ahí.`
        : `${q.dst} todavía no mandó nada, así que el switch no sabe dónde está: inunda por todos los puertos${vlans ? ` de la VLAN ${puertos[q.puerto]}` : ''} menos el de entrada.`}
      Además aprende (o refresca) que ${q.src} está en el puerto ${q.puerto}.</p>`,
  };
}

export const switchJuego = {
  id: 'switch-aprende',
  titulo: 'El switch que aprende',
  intro: 'Seguí la tabla MAC trama a trama: cada trama enseña dónde está su origen; el destino conocido sale por un solo puerto y el desconocido o broadcast se inunda. En difícil hay dos VLAN, con una tabla cada una.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil: VLAN' }],
  generar,
};
