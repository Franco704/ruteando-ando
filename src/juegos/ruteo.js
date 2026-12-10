// Juegos U3. Longest prefix match: reglas Basic Match y Longest Match de RFC 1812 §5.2.4.3 (resumidas).
// Camino OSPF por costo: Dijkstra sobre un grafo con costos, como en CNP3 (Link state routing).
import { azar, elegir, mezclar } from '../nucleo.js';
import { aEntero, aTexto, mascara } from './ipv4.js';

// Puro. tabla: [{ red: 'a.b.c.d', p, salto }]. Devuelve la ruta más específica que contiene a ip, o null.
export function lpm(tabla, ip) {
  const n = aEntero(ip);
  return tabla.filter((r) => ((n & mascara(r.p)) >>> 0) === aEntero(r.red)).sort((a, b) => b.p - a.p)[0] ?? null;
}

const SALTOS = ['192.0.2.1 (Gi0/0)', '198.51.100.1 (Gi0/1)', '203.0.113.1 (Gi0/2)', '10.255.0.1 (Gi0/3)', '172.31.0.1 (Se0/0)', '10.254.0.2 (Gi0/4)'];
const red = (n, p) => aTexto((n & mascara(p)) >>> 0);

function generarLpm(nivel) {
  // Las rutas anidan sobre una misma dirección base: así varias coinciden y gana la más larga.
  const base = (((elegir([11, 23, 45, 66, 82, 100, 131, 150, 172, 185, 198]) + azar(4)) << 24) | (azar(256) << 16) | (azar(256) << 8) | azar(256)) >>> 0;
  const largos = nivel === 'facil' ? [8, 16, 24] : nivel === 'medio' ? mezclar([12, 16, 20, 22, 24, 26]).slice(0, 3).sort((a, b) => a - b)
    : mezclar([14, 18, 21, 23, 25, 27, 28]).slice(0, 4).sort((a, b) => a - b);
  const saltos = mezclar(SALTOS);
  const tabla = [{ red: '0.0.0.0', p: 0, salto: saltos[0] }, ...largos.map((p, i) => ({ red: red(base, p), p, salto: saltos[i + 1] }))];
  // El destino comparte con la base los bits hasta un largo elegido y difiere justo después: coincide con las rutas más cortas.
  const corte = elegir([0, ...largos]);
  const sig = largos.find((p) => p > corte);
  let dest = base;
  // El bit a cambiar va de max(corte, 4) en adelante: así el primer octeto no salta a 0, 127 o 224+ (multicast y reservadas).
  const desde = Math.max(corte, 4);
  if (sig) { const bit = 31 - desde - azar(sig - desde); dest = (base ^ (1 << bit)) >>> 0; }
  dest = ((dest & ~0xff) | (1 + azar(254))) >>> 0; // puede cambiar qué ruta gana en /25 o más: la respuesta se calcula después
  const ip = aTexto(dest), gana = lpm(tabla, ip);
  const filas = mezclar(tabla);
  const opciones = mezclar(tabla.map((r) => r.salto));
  return {
    html: `<p>Un router tiene esta tabla de ruteo:</p>
      <div class="table-wrap"><table><thead><tr><th>Prefijo</th><th>Siguiente salto (interfaz)</th></tr></thead>
      <tbody>${filas.map((r) => `<tr><td><code>${r.red}/${r.p}</code></td><td>${r.salto}</td></tr>`).join('')}</tbody></table></div>
      <p><strong>Llega un paquete para <code>${ip}</code>. ¿Por dónde sale?</strong></p>`,
    opciones, correcta: opciones.indexOf(gana.salto),
    explicacion: `<p>Coinciden: ${tabla.filter((r) => lpm([r], ip)).sort((a, b) => b.p - a.p).map((r) => `<code>${r.red}/${r.p}</code>`).join(', ')}. Gana la más larga, <code>${gana.red}/${gana.p}</code>, y el paquete sale por ${gana.salto}.</p>
      <p>Para cada ruta: aplicá su máscara a <code>${ip}</code> y compará con el prefijo. ${tabla.filter((r) => !lpm([r], ip)).map((r) => `<code>${ip}</code> con /${r.p} da <code>${red(dest, r.p)}</code>, distinto de <code>${r.red}</code>`).join('; ') || 'Todas coinciden'}.</p>`,
  };
}

// Puro. enlaces: [[a, b, costo]]. Devuelve dist y prev desde origen (Dijkstra), y el orden en que se fijó cada nodo.
export function dijkstra(nodos, enlaces, origen) {
  const dist = Object.fromEntries(nodos.map((n) => [n, Infinity])), prev = {}, orden = [], hecho = new Set();
  dist[origen] = 0;
  while (hecho.size < nodos.length) {
    const u = nodos.filter((n) => !hecho.has(n)).sort((a, b) => dist[a] - dist[b])[0];
    if (dist[u] === Infinity) break;
    hecho.add(u); orden.push(u);
    for (const [a, b, c] of enlaces) {
      const v = a === u ? b : b === u ? a : null;
      if (v && !hecho.has(v) && dist[u] + c < dist[v]) { dist[v] = dist[u] + c; prev[v] = u; }
    }
  }
  return { dist, prev, orden };
}

export const camino = (prev, origen, destino) => { const c = [destino]; while (c[0] !== origen) c.unshift(prev[c[0]]); return c; };

// Cuenta caminos mínimos para descartar rondas con empate (la respuesta sería ambigua).
function unico(nodos, enlaces, destino) {
  const { dist } = dijkstra(nodos, enlaces, 'R1');
  const cuenta = { R1: 1 };
  for (const u of [...nodos].sort((a, b) => dist[a] - dist[b]).slice(1)) {
    cuenta[u] = enlaces.reduce((s, [a, b, c]) => { const v = a === u ? b : b === u ? a : null; return v && dist[v] + c === dist[u] ? s + (cuenta[v] ?? 0) : s; }, 0);
  }
  return cuenta[destino] === 1;
}

function generarOspf(nivel) {
  const n = nivel === 'facil' ? 4 : nivel === 'medio' ? 5 : 6;
  const nodos = Array.from({ length: n }, (_, i) => `R${i + 1}`);
  const costos = nivel === 'facil' ? [1, 2, 5, 10] : [1, 2, 4, 5, 10, 20, 64];
  for (;;) {
    // Un camino que pasa por todos (así es conexo) y algunos enlaces extra.
    const orden = ['R1', ...mezclar(nodos.slice(1))];
    const pares = new Set(orden.slice(1).map((v, i) => [orden[i], v].sort().join('-')));
    for (let k = 0; k < n - 1; k++) pares.add([elegir(nodos), elegir(nodos)].sort().join('-'));
    const enlaces = [...pares].map((s) => s.split('-')).filter(([a, b]) => a !== b).map(([a, b]) => [a, b, elegir(costos)]);
    const destino = elegir(nodos.slice(1));
    if (!unico(nodos, enlaces, destino)) continue;
    const { dist, prev, orden: fijados } = dijkstra(nodos, enlaces, 'R1');
    const c = camino(prev, 'R1', destino);
    if (c.length < 3) continue; // que no sea el vecino directo por el enlace más barato: no enseña nada
    const tablaHtml = `<div class="table-wrap"><table><thead><tr><th>Enlace</th><th>Costo</th></tr></thead><tbody>${enlaces.map(([a, b, k]) => `<tr><td>${a} — ${b}</td><td>${k}</td></tr>`).join('')}</tbody></table></div>`;
    const explicacion = `<p>Dijkstra desde R1 fija los routers en este orden: ${fijados.map((u) => `${u} (${dist[u]})`).join(', ')}.</p>
      <p>El camino más barato a ${destino} es ${c.join(' → ')}, con costo ${c.slice(1).map((v, i) => enlaces.find(([a, b]) => (a === c[i] && b === v) || (b === c[i] && a === v))[2]).join(' + ')} = ${dist[destino]}. El siguiente salto de R1 es ${c[1]}.</p>`;
    if (nivel === 'dificil') {
      const vecinos = enlaces.flatMap(([a, b]) => (a === 'R1' ? [b] : b === 'R1' ? [a] : []));
      const opciones = mezclar([...new Set(vecinos)]);
      if (opciones.length < 2) continue;
      return { html: `<p>Los enlaces de un área OSPF y su costo:</p>${tablaHtml}<p><strong>¿A qué vecino le manda R1 los paquetes para ${destino}?</strong></p>`,
        opciones, correcta: opciones.indexOf(c[1]), explicacion };
    }
    const respuesta = String(dist[destino]);
    return { html: `<p>Los enlaces de un área OSPF y su costo:</p>${tablaHtml}<p><strong>¿Cuánto cuesta el camino más barato de R1 a ${destino}?</strong></p>`,
      placeholder: 'un número', respuesta, validar: (t) => t.trim() === respuesta, explicacion };
  }
}

export const lpmJuego = {
  id: 'lpm',
  titulo: 'Longest prefix match',
  intro: 'De todas las rutas que contienen al destino, gana la de prefijo más largo; la default (/0) solo si no hay otra. En fácil los prefijos cortan en el octeto; después, no.',
  niveles: [{ id: 'facil', nombre: 'Fácil: /8, /16, /24' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar: generarLpm,
};

export const ospfJuego = {
  id: 'ospf-costo',
  titulo: 'Camino OSPF por costo',
  intro: 'Cada router conoce el mapa entero y corre Dijkstra: el camino que gana es el de menor costo total, no el de menos saltos. En difícil hay que decir por qué vecino sale el paquete.',
  niveles: [{ id: 'facil', nombre: 'Fácil: 4 routers' }, { id: 'medio', nombre: 'Medio: 5 routers' }, { id: 'dificil', nombre: 'Difícil: siguiente salto' }],
  generar: generarOspf,
};
