// Tests del motor: progreso, regla de recepción ARP (RFC 826) y rondas del juego. Correr con: npm test
import { expandir, abreviar, completa, eui64, notacionJuego, euiJuego } from '../src/juegos/ipv6.js';
import { lpm, dijkstra, camino, lpmJuego, ospfJuego } from '../src/juegos/ruteo.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { puntaje, resumen, APROBAR, guardarPuntaje, completada, guardarRacha, mejorRacha } from '../src/estudio/progreso.js';
import { procesar, generar, MI_IP } from '../src/juegos/arp-falso.js';
import { LECCIONES, UNIDADES } from '../src/temario.js';
import { JUEGOS } from '../src/juegos/indice.js';

test('puntaje y resumen de progreso', () => {
  assert.equal(puntaje(5, 8), 63);
  assert.equal(puntaje(0, 0), 0);
  assert.deepEqual(resumen(['a', 'b', 'c', 'd'], { a: APROBAR, b: APROBAR - 1, c: 100 }), { hechas: 2, total: 4, pct: 50 });
  assert.deepEqual(resumen([], {}), { hechas: 0, total: 0, pct: 0 });
});

test('el puntaje guardado solo mejora y la racha solo sube', () => {
  guardarPuntaje('t1', 80); guardarPuntaje('t1', 40);
  assert.ok(completada('t1'));
  assert.equal(guardarRacha('j', 'facil', 3), true);
  assert.equal(guardarRacha('j', 'facil', 2), false);
  assert.equal(mejorRacha('j', 'facil'), 3);
});

test('regla de recepción de la RFC 826', () => {
  const t0 = { '10.0.0.1': 'gw' };
  // desconocido, no es para mí: nada
  assert.deepEqual(procesar(t0, { op: 1, sha: 'x', spa: '10.0.0.5', tpa: '10.0.0.9' }).tabla, t0);
  // desconocido, para mí: agrega
  assert.equal(procesar(t0, { op: 1, sha: 'x', spa: '10.0.0.5', tpa: MI_IP }).tabla['10.0.0.5'], 'x');
  // conocido, aunque no sea para mí y sea respuesta: actualiza (lo que aprovecha el envenenamiento)
  assert.equal(procesar(t0, { op: 2, sha: 'malo', spa: '10.0.0.1', tpa: '10.0.0.30' }).tabla['10.0.0.1'], 'malo');
  // no modifica la tabla de entrada
  assert.equal(t0['10.0.0.1'], 'gw');
});

test('rondas del juego ARP: opciones válidas y respuesta coherente', () => {
  for (const nivel of ['facil', 'medio', 'dificil']) {
    for (let i = 0; i < 300; i++) {
      const r = generar(nivel);
      assert.ok(r.opciones.length >= 3, 'al menos 3 opciones');
      assert.equal(new Set(r.opciones).size, r.opciones.length, 'sin opciones repetidas');
      assert.ok(r.correcta >= 0 && r.correcta < r.opciones.length);
      assert.match(r.html, /RFC 826/);
    }
  }
});

test('temario: 14 unidades, lecciones completas y juegos registrados', () => {
  assert.equal(UNIDADES.length, 14);
  for (const l of LECCIONES) {
    assert.ok(UNIDADES.some((u) => u.n === l.unidad), `${l.id}: unidad`);
    assert.ok(l.quiz.length >= 5 && l.quiz.length <= 8, `${l.id}: 5 a 8 preguntas`);
    for (const q of l.quiz) assert.ok(q.a >= 0 && q.a < q.o.length && q.e, `${l.id}: ${q.q}`);
    for (const j of l.juegos || []) assert.ok(JUEGOS[j], `${l.id}: juego ${j}`);
    if (l.lab) assert.ok(l.body.includes('<!--lab-->'), `${l.id}: marcador de lab`);
    if (l.juegos?.length) assert.ok(l.body.includes('<!--juegos-->'), `${l.id}: marcador de juegos`);
  }
});

import { latencia, formato, generar as generarLatencia } from '../src/juegos/latencia.js';
import { generar as generarEncapsula, PILAS, VXLAN } from '../src/juegos/encapsula.js';

test('latencia: ejemplos de Systems Approach §1.5.1', () => {
  assert.equal(latencia({ bytes: 25e6, bps: 10e6 }), 20);                 // imagen de 25 MB a 10 Mbps
  assert.ok(Math.abs(latencia({ bytes: 1, bps: 1e6 }) - 8e-6) < 1e-12);   // 1 byte a 1 Mbps: 8 µs
  assert.ok(Math.abs(latencia({ distancia: 1200e3, medio: 'fibra', bytes: 0, bps: 1 }) - 6e-3) < 1e-12);
  assert.equal(formato(120e-6), '120 µs');
  assert.equal(formato(400), '400 s');
});

test('rondas de los juegos de la unidad 0', () => {
  for (const [gen, nombre] of [[generarLatencia, 'latencia'], [generarEncapsula, 'encapsula']]) {
    for (const nivel of ['facil', 'medio', 'dificil']) {
      for (let i = 0; i < 300; i++) {
        const r = gen(nivel);
        assert.ok(r.opciones.length >= 3, `${nombre} ${nivel}: al menos 3 opciones`);
        assert.equal(new Set(r.opciones).size, r.opciones.length, `${nombre} ${nivel}: sin repetidas`);
        assert.ok(r.correcta >= 0, `${nombre} ${nivel}: la correcta está entre las opciones`);
      }
    }
  }
  // En medio, la opción correcta es el orden real de alguna pila
  const ordenes = [...PILAS, VXLAN].map((p) => p.capas.join(' → '));
  for (let i = 0; i < 100; i++) { const r = generarEncapsula('medio'); assert.ok(ordenes.includes(r.opciones[r.correcta])); }
});

test('la tarea de cada unidad está en su última lección', () => {
  for (const u of UNIDADES) {
    const ls = LECCIONES.filter((l) => l.unidad === u.n);
    ls.slice(0, -1).filter((l) => l.tarea).forEach((l) => assert.fail(`${l.id}: la tarea va en la última lección de la unidad`));
  }
});

import { subred, aEntero, aTexto } from '../src/juegos/ipv4.js';
import { generar as generarSubnetting } from '../src/juegos/subnetting.js';
import { armar, leer, checksum, generar as generarCabecera } from '../src/juegos/cabecera.js';

test('subred: ejemplos de Systems Approach §3.3.5 y bordes', () => {
  assert.equal(subred('128.96.34.15', 25).red, '128.96.34.0');
  assert.equal(subred('128.96.34.139', 25).red, '128.96.34.128');
  assert.equal(subred('128.96.34.15', 25).mascara, '255.255.255.128');
  assert.deepEqual(subred('172.16.77.200', 20), { red: '172.16.64.0', broadcast: '172.16.79.255', mascara: '255.255.240.0', primero: '172.16.64.1', ultimo: '172.16.79.254', hosts: 4094 });
  assert.equal(subred('10.9.8.7', 8).broadcast, '10.255.255.255');
  assert.equal(subred('192.168.1.6', 30).hosts, 2);
  assert.equal(aTexto(aEntero('255.0.128.1')), '255.0.128.1');
});

test('cabecera IPv4: checksum de los fragmentos de ipv4frags.pcap', () => {
  const base = { largo: 996, id: 0xb5d0, mf: 1, ttl: 64, proto: 1, origen: '2.1.1.2', destino: '2.1.1.1' };
  const b1 = armar(base);
  assert.equal(leer(b1).checksum, 0x9b44);
  assert.equal(checksum(b1), 0, 'una cabecera correcta suma cero');
  const h2 = leer(armar({ ...base, largo: 452, mf: 0, offset: 122 }));
  assert.equal(h2.checksum, 0xbcea);
  assert.equal(h2.offset * 8, 976);
});

test('rondas de los juegos de la unidad 1', () => {
  for (const nivel of ['facil', 'medio', 'dificil']) {
    for (let i = 0; i < 300; i++) {
      const s = generarSubnetting(nivel);
      assert.ok(s.validar(s.respuesta), `subnetting ${nivel}: acepta su propia respuesta`);
      assert.ok(!s.validar('0.0.0.0/0'), `subnetting ${nivel}: rechaza basura`);
      const r = generarCabecera(nivel);
      assert.ok(r.opciones.length >= 3, `cabecera ${nivel}: al menos 3 opciones`);
      assert.equal(new Set(r.opciones).size, r.opciones.length, `cabecera ${nivel}: sin repetidas`);
      assert.ok(r.correcta >= 0, `cabecera ${nivel}: la correcta está`);
    }
  }
});

import { procesar as procesarSwitch, BROADCAST, generar as generarSwitch } from '../src/juegos/switch.js';
import { calcular, generar as generarStp } from '../src/juegos/stp.js';

test('switch: aprende el origen, reenvía al conocido e inunda dentro de la VLAN', () => {
  const puertos = { 1: 10, 2: 10, 3: 10, 4: 20 };
  let r = procesarSwitch({}, { src: 'A', dst: 'B', puerto: 1 }, puertos);
  assert.deepEqual(r.salida, [2, 3], 'B desconocido: inunda la VLAN 10 menos el puerto de entrada');
  r = procesarSwitch(r.tabla, { src: 'B', dst: 'A', puerto: 2 }, puertos);
  assert.deepEqual(r.salida, [1], 'A ya se aprendió en el 1');
  assert.deepEqual(procesarSwitch(r.tabla, { src: 'A', dst: BROADCAST, puerto: 1 }, puertos).salida, [2, 3]);
  assert.deepEqual(procesarSwitch(r.tabla, { src: 'D', dst: 'A', puerto: 4 }, puertos).salida, [], 'A no está en la tabla de la VLAN 20 y no hay otros puertos');
});

test('STP: el ejemplo de CNP3 (Switch1, Switch4, Switch9)', () => {
  const sws = { S1: { prio: 1, mac: '00:00:00:00:00:01' }, S4: { prio: 4, mac: '00:00:00:00:00:04' }, S9: { prio: 9, mac: '00:00:00:00:00:09' } };
  const { raiz, costo, rol } = calcular(sws, [['S1', 'S4', 3], ['S1', 'S9', 1], ['S9', 'S4', 1]]);
  assert.equal(raiz, 'S1');
  assert.equal(costo.S4, 2);
  assert.equal(rol['S4>S9'], 'raiz', 'S4 llega más barato por S9');
  assert.equal(rol['S4>S1'], 'bloqueado', 'el BPDU de S1 en ese enlace es mejor');
  assert.equal(rol['S1>S4'], 'designado');
  assert.equal(Object.values(rol).filter((x) => x === 'bloqueado').length, 1);
  // Empate de prioridad: decide la MAC
  assert.equal(calcular({ A: { prio: 32768, mac: '00:00:00:00:00:0b' }, B: { prio: 32768, mac: '00:00:00:00:00:0a' } }, []).raiz, 'B');
});

test('rondas de los juegos de la unidad 2', () => {
  for (const [gen, nombre] of [[generarSwitch, 'switch'], [generarStp, 'stp']]) {
    for (const nivel of ['facil', 'medio', 'dificil']) {
      for (let i = 0; i < 300; i++) {
        const r = gen(nivel);
        assert.ok(r.opciones.length >= 3, `${nombre} ${nivel}: al menos 3 opciones`);
        assert.equal(new Set(r.opciones).size, r.opciones.length, `${nombre} ${nivel}: sin repetidas`);
        assert.ok(r.correcta >= 0, `${nombre} ${nivel}: la correcta está`);
      }
    }
  }
});

test('longest prefix match: el ejemplo de RFC 1812 §5.2.4.3', () => {
  const t = [{ red: '10.144.2.0', p: 24, salto: 'a' }, { red: '10.144.0.0', p: 16, salto: 'b' }, { red: '10.0.0.0', p: 8, salto: 'c' }, { red: '0.0.0.0', p: 0, salto: 'd' }];
  assert.equal(lpm(t, '10.144.2.5').salto, 'a');
  assert.equal(lpm(t, '10.144.3.5').salto, 'b');
  assert.equal(lpm(t, '10.200.0.1').salto, 'c');
  assert.equal(lpm(t, '8.8.8.8').salto, 'd');
  assert.equal(lpm(t.slice(0, 3), '8.8.8.8'), null);
});

test('Dijkstra: gana el costo, no los saltos', () => {
  const { dist, prev } = dijkstra(['R1', 'R2', 'R3', 'R4'], [['R1', 'R2', 10], ['R1', 'R3', 1], ['R3', 'R4', 1], ['R4', 'R2', 1]], 'R1');
  assert.equal(dist.R2, 3);
  assert.deepEqual(camino(prev, 'R1', 'R2'), ['R1', 'R3', 'R4', 'R2']);
});

test('rondas de los juegos de la unidad 3', () => {
  for (const j of [lpmJuego, ospfJuego]) {
    for (const { id: nivel } of j.niveles) {
      for (let i = 0; i < 300; i++) {
        const r = j.generar(nivel);
        if (r.opciones) {
          assert.ok(r.opciones.length >= 2, `${j.id} ${nivel}: al menos 2 opciones`);
          assert.equal(new Set(r.opciones).size, r.opciones.length, `${j.id} ${nivel}: sin repetidas`);
          assert.ok(r.correcta >= 0, `${j.id} ${nivel}: la correcta está`);
        } else {
          assert.ok(r.validar(r.respuesta), `${j.id} ${nivel}: la respuesta valida`);
        }
      }
    }
  }
});

test('IPv6: los ejemplos de notación de RFC 4291 §2.2', () => {
  const casos = [['2001:DB8:0:0:8:800:200C:417A', '2001:db8::8:800:200c:417a'], ['FF01:0:0:0:0:0:0:101', 'ff01::101'], ['0:0:0:0:0:0:0:1', '::1'], ['0:0:0:0:0:0:0:0', '::']];
  for (const [larga, corta] of casos) {
    assert.equal(abreviar(expandir(larga)), corta);
    assert.deepEqual(expandir(corta), expandir(larga));
  }
  assert.equal(completa(expandir('2001:db8::1')), '2001:0db8:0000:0000:0000:0000:0000:0001');
  assert.equal(abreviar(expandir('2001:0:0:1:0:0:0:1')), '2001:0:0:1::1', 'la racha más larga');
  assert.equal(abreviar(expandir('2001:db8:0:0:1:0:0:1')), '2001:db8::1:0:0:1', 'empate: la primera');
  for (const malo of ['1::2::3', '1:2:3:4:5:6:7', '12345::', 'g::1', '1:2:3:4:5:6:7:8:9', '1:2:3:4::5:6:7:8']) assert.equal(expandir(malo), null, malo);
});

test('IPv6: EUI-64 con direcciones de v6.pcap', () => {
  const id = (mac) => abreviar([0xfe80, 0, 0, 0, ...eui64(mac)]);
  assert.equal(id('00:00:86:05:80:da'), 'fe80::200:86ff:fe05:80da');
  assert.equal(id('00:60:97:07:69:ea'), 'fe80::260:97ff:fe07:69ea');
  assert.equal(id('00:c0:df:47:03:3e'), 'fe80::2c0:dfff:fe47:33e');
  assert.equal(id('50:54:00:da:48:bf'), 'fe80::5254:ff:feda:48bf', '0x50 tiene el bit U/L en 0: se prende y queda 0x52');
});

test('rondas de los juegos de la unidad 4', () => {
  for (const j of [notacionJuego, euiJuego]) {
    for (const { id: nivel } of j.niveles) {
      for (let i = 0; i < 300; i++) {
        const r = j.generar(nivel);
        assert.ok(r.validar(r.respuesta), `${j.id} ${nivel}: la respuesta valida (${r.respuesta})`);
        assert.ok(!r.validar('2001:db8::dead:beef:1'), `${j.id} ${nivel}: no acepta cualquier cosa`);
      }
    }
  }
});

import { intercambio, resolver, doraJuego, dnsJuego } from '../src/juegos/servicios.js';

test('DHCP: el intercambio coincide con dhcp.pcap y con el relay de The Ultimate PCAP', () => {
  const par = (p) => `${p.src} → ${p.dst}`;
  // dhcp.pcap: sin relay, bandera B apagada → OFFER y ACK en unicast a yiaddr
  assert.deepEqual(intercambio({ servidor: '192.168.0.1', ip: '192.168.0.10' }).map(par),
    ['0.0.0.0 → 255.255.255.255', '192.168.0.1 → 192.168.0.10', '0.0.0.0 → 255.255.255.255', '192.168.0.1 → 192.168.0.10']);
  // Ultimate, paquetes 36937 a 36946: relay 192.168.69.1, servidor 192.168.3.53, del 67 al 67 con giaddr
  const r = intercambio({ servidor: '192.168.3.53', ip: '192.168.69.240', relay: '192.168.69.1' });
  assert.deepEqual(r.slice(0, 4).map(par), ['0.0.0.0 → 255.255.255.255', '192.168.69.1 → 192.168.3.53', '192.168.3.53 → 192.168.69.1', '192.168.69.1 → 192.168.69.240']);
  assert.ok(r.filter((p) => p.de !== 'cliente').every((p) => p.giaddr === '192.168.69.1'));
  assert.deepEqual([r[1].sport, r[1].dport, r[2].dport], [67, 67, 67]);
  // bandera B prendida: la respuesta va a broadcast; renovación: unicast con ciaddr, sin relay
  assert.equal(intercambio({ servidor: 's', ip: 'i', b: true })[1].dst, '255.255.255.255');
  assert.deepEqual(intercambio({ servidor: 's', ip: 'i', relay: 'g', renovar: true }).map(par), ['i → s', 's → i']);
});

test('DNS: el ejemplo de Systems Approach §9.3.1, caché, alias y NXDOMAIN', () => {
  const r = resolver('penguins.cs.princeton.edu');
  assert.deepEqual(r.pasos.map((p) => p.zona), ['.', 'edu', 'princeton.edu', 'cs.princeton.edu']);
  assert.equal(r.ip, '128.112.155.166');
  assert.equal(resolver('penguins.cs.princeton.edu', { zonas: ['edu'] }).pasos.length, 3);
  assert.equal(resolver('email.princeton.edu', { zonas: ['princeton.edu', 'cs.princeton.edu'] }).pasos.length, 1, 'la zona cs no sirve para email');
  const c = resolver('penguins.cs.princeton.edu', { respuestas: { 'penguins.cs.princeton.edu': { A: '1.2.3.4' } } });
  assert.deepEqual([c.pasos.length, c.ip], [0, '1.2.3.4']);
  // alias a otra rama: después de la raíz, ar, com.ar y tienda.com.ar, vuelve a la raíz por com
  const a = resolver('www.tienda.com.ar');
  assert.deepEqual(a.pasos.map((p) => p.zona), ['.', 'ar', 'com.ar', 'tienda.com.ar', '.', 'com', 'ejemplo.com']);
  assert.equal(a.ip, '203.0.113.80');
  assert.deepEqual(resolver('www.cs.princeton.edu', { zonas: ['cs.princeton.edu'] }).pasos.map((p) => p.tipo), ['cname', 'respuesta'], 'el alias en la misma zona');
  const nx = resolver('wwww.ejemplo.com', { zonas: ['com'] });
  assert.deepEqual([nx.pasos.at(-1).tipo, nx.ip, nx.pasos.length], ['nxdomain', null, 2]);
});

test('rondas de los juegos de la unidad 5', () => {
  for (const j of [doraJuego, dnsJuego]) {
    for (const { id: nivel } of j.niveles) {
      for (let i = 0; i < 300; i++) {
        const r = j.generar(nivel);
        assert.ok(r.opciones.length >= 3, `${j.id} ${nivel}: al menos 3 opciones`);
        assert.equal(new Set(r.opciones).size, r.opciones.length, `${j.id} ${nivel}: sin repetidas`);
        assert.ok(r.correcta >= 0, `${j.id} ${nivel}: la correcta está`);
      }
    }
  }
});

import { dirCoincide, evaluar, lineaTexto, aclJuego } from '../src/juegos/acl.js';

test('ACL: wildcards, primera coincidencia y deny implícito', () => {
  assert.ok(dirCoincide({ ip: '192.168.10.0', wc: '0.0.0.255' }, '192.168.10.77'));
  assert.ok(!dirCoincide({ ip: '192.168.10.0', wc: '0.0.0.255' }, '192.168.11.77'));
  assert.ok(dirCoincide({ ip: '192.168.10.16', wc: '0.0.0.15' }, '192.168.10.31'));
  assert.ok(!dirCoincide({ ip: '192.168.10.16', wc: '0.0.0.15' }, '192.168.10.32'));
  assert.ok(dirCoincide({ ip: '10.0.0.0', wc: '0.0.1.255' }, '10.0.1.200'), '/23');
  assert.ok(dirCoincide('any', '8.8.8.8'));
  const acl = [
    { accion: 'deny', proto: 'tcp', src: 'any', dst: { ip: '10.0.50.10', wc: '0.0.0.0' }, op: { tipo: 'eq', a: 22 } },
    { accion: 'permit', proto: 'tcp', src: { ip: '192.168.10.0', wc: '0.0.0.255' }, dst: 'any', op: { tipo: 'range', a: 20, b: 443 } },
  ];
  const p = (proto, dport, src = '192.168.10.5') => ({ proto, dport, src, dst: '10.0.50.10' });
  assert.equal(evaluar(acl, p('tcp', 22)), 0, 'el deny de arriba gana aunque la 2 también coincida');
  assert.equal(evaluar(acl, p('tcp', 443)), 1);
  assert.equal(evaluar(acl, p('tcp', 8080)), -1, 'fuera del rango: deny implícito');
  assert.equal(evaluar(acl, p('udp', 53)), -1, 'tcp no coincide con udp');
  assert.equal(evaluar(acl, p('tcp', 80, '192.168.20.5')), -1);
  assert.equal(lineaTexto(acl[0], 110), 'access-list 110 deny tcp any host 10.0.50.10 eq 22');
  assert.equal(lineaTexto({ accion: 'permit', src: { ip: '192.168.10.0', wc: '0.0.0.255' } }, 10), 'access-list 10 permit 192.168.10.0 0.0.0.255');
});

test('rondas del juego de la unidad 6', () => {
  const vistas = new Set();
  for (const { id: nivel } of aclJuego.niveles) {
    for (let i = 0; i < 400; i++) {
      const r = aclJuego.generar(nivel);
      assert.ok(r.opciones.length >= 4 && r.correcta >= 0 && r.correcta < r.opciones.length, nivel);
      assert.equal(new Set(r.opciones).size, r.opciones.length);
      vistas.add(r.correcta === r.opciones.length - 1 ? 'implicito' : 'linea');
    }
  }
  assert.deepEqual([...vistas].sort(), ['implicito', 'linea'], 'salen las dos clases de respuesta');
});

import { conexion, rstCerrado, PAQUETES, protocoloJuego, tcpJuego } from '../src/juegos/trafico.js';

test('TCP: el modelo coincide con la traza de Kurose y con 200722_tcp_anon', () => {
  // tcp-wireshark-trace1-1: ISN 4236649187 y 1068969752; el primer segmento de datos lleva 1448 bytes
  const k = conexion({ isnC: 4236649187, isnS: 1068969752, datos: [{ de: 'c', len: 1448 }] });
  assert.deepEqual(k.slice(0, 4).map((s) => [s.flags.join(','), s.seq, s.ack]), [
    ['SYN', 4236649187, null], ['SYN,ACK', 1068969752, 4236649188], ['ACK', 4236649188, 1068969753], ['PSH,ACK', 4236649188, 1068969753]]);
  assert.equal(k[4].ack, 4236649188 + 1448);
  // 200722_tcp_anon, segunda conexión (relativos): el cliente manda 9519 bytes, el servidor 6 y cierra primero (paquetes 32 a 35)
  const a = conexion({ isnC: 0, isnS: 0, datos: [{ de: 'c', len: 9519 }, { de: 's', len: 6 }], cierra: 's' });
  assert.deepEqual(a.slice(-4).map((s) => [s.de, s.flags.join(','), s.seq, s.ack]), [
    ['s', 'FIN,ACK', 7, 9520], ['c', 'ACK', 9520, 8], ['c', 'FIN,ACK', 9520, 8], ['s', 'ACK', 8, 9521]]);
  // los números dan la vuelta en 2^32
  assert.equal(conexion({ isnC: 2 ** 32 - 1, isnS: 5 })[1].ack, 0);
});

test('TCP: RST a un puerto cerrado (RFC 9293 §3.5.2)', () => {
  assert.deepEqual(rstCerrado({ flags: ['SYN'], seq: 1000, ack: null, len: 0 }), { flags: ['RST', 'ACK'], seq: 0, ack: 1001, len: 0 });
  assert.deepEqual(rstCerrado({ flags: ['ACK'], seq: 50, ack: 777, len: 0 }), { flags: ['RST'], seq: 777, ack: null, len: 0 });
});

test('rondas de los juegos de la unidad 7', () => {
  for (const nivel of ['facil', 'medio', 'dificil']) assert.ok(PAQUETES.filter((p) => p.nivel === nivel).length >= 6);
  for (const j of [protocoloJuego, tcpJuego]) for (const { id } of j.niveles) for (let i = 0; i < 300; i++) {
    const r = j.generar(id);
    assert.ok(r.html && r.explicacion);
    if (r.opciones) { assert.ok(r.correcta >= 0 && r.correcta < r.opciones.length, `${j.id} ${id}: ${r.html}`); assert.equal(new Set(r.opciones).size, r.opciones.length); }
    else assert.ok(r.validar(r.respuesta) && !r.validar('x'));
  }
});

import { decidir, VEREDICTOS, triageJuego } from '../src/juegos/triage.js';

test('triage: el veredicto separa falso positivo, sin impacto y escalar', () => {
  const [FP, CERRAR, ESCALAR] = [0, 1, 2];
  assert.equal(decidir({ tipo: 'escaneo', interno: false }), CERRAR);
  assert.equal(decidir({ tipo: 'escaneo', interno: true }), ESCALAR);
  assert.equal(decidir({ tipo: 'web', status: 404 }), CERRAR);
  assert.equal(decidir({ tipo: 'web', status: 200 }), ESCALAR);
  assert.equal(decidir({ tipo: 'ssh', exitoso: true }), ESCALAR);
  assert.equal(decidir({ tipo: 'dns', antivirus: true }), FP);
  assert.equal(decidir({ tipo: 'beacon', conocido: false }), ESCALAR);
  assert.equal(decidir({ tipo: 'exe', actualizaciones: true }), FP);
  assert.throws(() => decidir({ tipo: 'otro' }));
});

test('rondas del juego de la unidad 8', () => {
  for (const { id } of triageJuego.niveles) {
    const vistas = new Set();
    for (let i = 0; i < 300; i++) {
      const r = triageJuego.generar(id);
      assert.ok(r.html && r.explicacion && r.opciones === VEREDICTOS);
      assert.ok(r.correcta >= 0 && r.correcta < 3);
      assert.equal(r.html.includes('Pista'), id === 'facil');
      vistas.add(r.correcta);
    }
    assert.equal(vistas.size, 3, `${id}: salen los tres veredictos`);
  }
});

import { mejorRuta, armar as armarBgp, bgpJuego } from '../src/juegos/bgp.js';

test('BGP: proceso de decisión de RFC 4271 §9.1.2.2', () => {
  const r = (o) => ({ lp: 100, camino: [64501, 64496], origen: 'IGP', ibgp: false, costo: 10, rid: '192.0.2.9', par: '198.51.100.9', ...o });
  // LOCAL_PREF manda aunque el camino sea más largo
  assert.equal(mejorRuta([r({}), r({ lp: 200, camino: [64502, 64497, 64498, 64496] })]).gana, 1);
  // un AS_SET cuenta como 1
  assert.equal(mejorRuta([r({ camino: [64501, 64497, 64496] }), r({ camino: [64502, [64497, 64498, 64499]] })]).gana, 1);
  // ORIGIN: IGP < EGP < INCOMPLETE
  assert.equal(mejorRuta([r({ origen: 'INCOMPLETE' }), r({ origen: 'EGP' })]).gana, 1);
  // MED solo entre rutas del mismo AS vecino: con vecinos distintos decide el costo
  assert.equal(mejorRuta([r({ med: 5, costo: 30 }), r({ camino: [64502, 64496], med: 100, costo: 10 })]).gana, 1);
  assert.equal(mejorRuta([r({ med: 50 }), r({ med: 5, costo: 30 })]).gana, 1);
  // sin MED cuenta como 0
  assert.equal(mejorRuta([r({ med: 10 }), r({ costo: 30 })]).gana, 1);
  // eBGP sobre iBGP, antes que el costo
  assert.equal(mejorRuta([r({ ibgp: true, costo: 1 }), r({ costo: 50 })]).gana, 1);
  // NEXT_HOP inalcanzable queda fuera aunque tenga más LOCAL_PREF
  assert.equal(mejorRuta([r({ lp: 500, resoluble: false }), r({})]).gana, 1);
  // desempates finales: router ID y dirección del par
  assert.equal(mejorRuta([r({ rid: '192.0.2.20' }), r({ rid: '192.0.2.3' })]).gana, 1);
  assert.equal(mejorRuta([r({ par: '198.51.100.20' }), r({ par: '198.51.100.3' })]).gana, 1);
});

test('rondas del juego de la unidad 9', () => {
  for (const { id } of bgpJuego.niveles) for (let i = 0; i < 400; i++) {
    const { rutas, k, paso } = armarBgp(id);
    assert.equal(mejorRuta(rutas).gana, k, `${id} ${paso}`);
    const ronda = bgpJuego.generar(id);
    assert.ok(ronda.correcta >= 0 && ronda.correcta < ronda.opciones.length && ronda.explicacion.includes('<li>'));
  }
});

import { pilas, operacion, armar as armarLsp, lspJuego } from '../src/juegos/lsp.js';

test('LSP: push, swap, pop, PHP y etiqueta VPN', () => {
  // sin PHP: cada enlace lleva la etiqueta que anunció el siguiente; PE2 hace pop
  const a = { anuncia: [null, 100, 200, 300], vpn: null };
  assert.deepEqual(pilas(a), [[100], [200], [300]]);
  assert.deepEqual([0, 1, 2, 3].map((i) => operacion(a, i)), ['push', 'swap', 'swap', 'pop']);
  // con PHP: el último anunció 3 y al último enlace no va etiqueta
  const b = { anuncia: [null, 100, 200, 3], vpn: null };
  assert.deepEqual(pilas(b), [[100], [200], []]);
  assert.deepEqual([0, 1, 2, 3].map((i) => operacion(b, i)), ['push', 'swap', 'pop', 'ip']);
  // VPN de capa 3: la etiqueta VPN viaja abajo y al final queda sola
  const c = { anuncia: [null, 100, 3], vpn: 17 };
  assert.deepEqual(pilas(c), [[100, 17], [17]]);
  assert.deepEqual([0, 1, 2].map((i) => operacion(c, i)), ['push2', 'pop', 'popvpn']);
});

test('rondas del juego de la unidad 10', () => {
  for (const { id } of lspJuego.niveles) for (let i = 0; i < 400; i++) {
    const c = armarLsp(id);
    assert.ok(!c.anuncia.slice(1, -1).includes(3), 'implicit null solo en el último');
    if (id === 'facil') assert.ok(!c.anuncia.includes(3) && c.vpn == null);
    if (id !== 'dificil') assert.equal(c.vpn, null);
    const r = lspJuego.generar(id);
    assert.equal(new Set(r.opciones).size, r.opciones.length, 'opciones sin repetir');
    assert.ok(r.opciones.length >= 4 && r.correcta >= 0 && r.correcta < r.opciones.length);
  }
});

import { enlaces, sobresuscripcion, valorDscp, nombreDscp, byteTos, precedencia, tresCapasJuego, qosJuego } from '../src/juegos/diseno.js';
import { aplicarEstado, armarEstado, playbookJuego } from '../src/juegos/playbook.js';
import { DESAFIOS, comprobar, normalizar, desafiosJuego } from '../src/juegos/desafios.js';

test('diseño de campus: cuentas de la guía de Cisco', () => {
  assert.equal(enlaces(3, false), 3); assert.equal(enlaces(3, true), 6);
  assert.equal(enlaces(8, false), 28); assert.equal(enlaces(8, true), 16);
  assert.equal(sobresuscripcion([[12, 10], [36, 1]], [2, 10]), 7.8);   // 156:20
  assert.equal(sobresuscripcion([[8, 5], [32, 1]], [2, 10]), 3.6);     // 72:20
  assert.equal(sobresuscripcion([[48, 10], [144, 1]], [4, 10]), 15.6); // 624:40
  assert.equal(sobresuscripcion([[32, 25]], [2, 40]), 10);             // 800:80
  assert.equal(sobresuscripcion([[96, 1], [6, 5]], [2, 25]), 2.52);    // la tarea
});

test('DSCP: nombres, valores, byte DS y precedencia (RFC 2474)', () => {
  assert.equal(valorDscp('EF'), 46); assert.equal(valorDscp('DF'), 0); assert.equal(valorDscp('CS6'), 48);
  assert.equal(valorDscp('AF41'), 34); assert.equal(valorDscp('AF31'), 26); assert.equal(valorDscp('AF13'), 14);
  assert.equal(valorDscp('AF51'), null); assert.equal(valorDscp('CS8'), null);
  assert.equal(nombreDscp(46), 'EF'); assert.equal(nombreDscp(34), 'AF41'); assert.equal(nombreDscp(5), null);
  assert.equal(byteTos(46), '0xb8');                                   // como en la captura VoIP
  assert.equal(precedencia(valorDscp('AF31')), precedencia(valorDscp('CS3'))); // 011010 ≈ 011000
  for (const n of ['DF', 'EF', 'CS1', 'CS7', 'AF11', 'AF43']) assert.equal(nombreDscp(valorDscp(n)), n);
});

test('rondas de los juegos de la unidad 11', () => {
  for (const j of [tresCapasJuego, qosJuego]) for (const { id } of j.niveles) for (let i = 0; i < 400; i++) {
    const r = j.generar(id);
    assert.equal(new Set(r.opciones).size, r.opciones.length, `${j.id} ${id}: opciones sin repetir`);
    assert.ok(r.opciones.length >= 3 && r.correcta >= 0 && r.correcta < r.opciones.length, `${j.id} ${id}: correcta`);
    assert.ok(!/undefined|NaN/.test(r.html + r.opciones.join() + r.explicacion), `${j.id} ${id}: texto`);
  }
});

test('estados de los módulos de recursos (ejemplos de ios_vlans)', () => {
  const antes = { 10: { nombre: 'ventas', mtu: 1500 }, 20: { nombre: 'voz', mtu: 610 }, 30: { nombre: 'camaras', mtu: 1500 } };
  const config = [{ id: 20, mtu: 700 }, { id: 50, nombre: 'nueva' }];
  assert.deepEqual(aplicarEstado(antes, config, 'merged'), { ...antes, 20: { nombre: 'voz', mtu: 700 }, 50: { nombre: 'nueva', mtu: 1500 } });
  assert.deepEqual(aplicarEstado(antes, config, 'replaced'), { ...antes, 20: { nombre: 'VLAN0020', mtu: 700 }, 50: { nombre: 'nueva', mtu: 1500 } });
  assert.deepEqual(aplicarEstado(antes, config, 'overridden'), { 20: { nombre: 'VLAN0020', mtu: 700 }, 50: { nombre: 'nueva', mtu: 1500 } });
  assert.deepEqual(aplicarEstado(antes, config, 'deleted'), { 10: antes[10], 30: antes[30] });
  assert.deepEqual(aplicarEstado(antes, [], 'deleted'), {});
  assert.equal(antes[20].mtu, 610, 'no modifica la entrada');
  for (let i = 0; i < 200; i++) {
    const { antes: a, config: c, estado, despues } = armarEstado();
    const iguales = ['merged', 'replaced', 'overridden', 'deleted'].filter((e) => JSON.stringify(aplicarEstado(a, c, e)) === JSON.stringify(despues));
    assert.ok(iguales.includes(estado) && iguales.length === 1, 'un solo estado posible');
  }
});

test('rondas del juego de la unidad 12', () => {
  for (const { id } of playbookJuego.niveles) for (let i = 0; i < 400; i++) {
    const r = playbookJuego.generar(id);
    assert.equal(new Set(r.opciones).size, r.opciones.length, `${id}: opciones sin repetir`);
    assert.ok(r.opciones.length >= 3 && r.correcta >= 0 && r.correcta < r.opciones.length, `${id}: correcta`);
    assert.ok(!/undefined|NaN/.test(r.html + r.opciones.join() + r.explicacion), `${id}: texto`);
  }
});

test('desafíos de captura: respuestas, variantes y rondas', () => {
  for (const d of DESAFIOS) for (const r of d.r) assert.ok(comprobar(d, r) && comprobar(d, ` ${r.toUpperCase()} `), `${d.archivo}: ${r}`);
  const por = (q) => DESAFIOS.find((d) => d.q.includes(q));
  assert.ok(comprobar(por('raíz'), '00-1C-0E-87-78-00'), 'MAC con guiones');
  assert.ok(!comprobar(por('fragmento'), '122'), 'el offset va en bytes');
  assert.ok(comprobar(por('rcode'), 'NXDOMAIN'));
  assert.equal(normalizar('  Cisco   1601 '), 'cisco 1601');
  for (const { id } of desafiosJuego.niveles) {
    assert.ok(DESAFIOS.filter((d) => d.nivel === id).length >= 4, `${id}: al menos 4 desafíos`);
    for (let i = 0; i < 50; i++) {
      const r = desafiosJuego.generar(id);
      assert.ok(r.validar(r.respuesta) && !r.validar('x'), `${id}: valida su respuesta`);
      assert.ok(!/undefined|NaN/.test(r.html + r.explicacion), `${id}: texto`);
    }
  }
});

import { htmlCuerpo } from '../src/estudio/plantillas.js';
test('el lab y los juegos entran enteros en su marcador (sin patrones $ de replace)', () => {
  for (const l of LECCIONES) {
    const h = htmlCuerpo(l);
    assert.ok(!h.includes('<!--lab-->') && !h.includes('<!--juegos-->'), `${l.id}: marcador sin reemplazar`);
    for (const t of ['<h2>Mirada SOC</h2>', '<h2>Para leer más</h2>']) assert.ok(h.split(t).length <= 2, `${l.id}: ${t} repetido`);
    if (l.lab) assert.ok(h.includes(l.lab.solucion), `${l.id}: solución del lab entera`);
  }
});


import { porTrunk, alRecibir, cruzar, vlanJuego } from '../src/juegos/vlan.js';
import { cumple, texto, nombrar, filtrosJuego } from '../src/juegos/filtros.js';
import { diagnosticar, ikeJuego } from '../src/juegos/ike.js';
import { buscar, vrfJuego } from '../src/juegos/vrf.js';

const rondasValidas = (juego, n = 400) => {
  for (const { id } of juego.niveles) for (let i = 0; i < n; i++) {
    const r = juego.generar(id);
    assert.ok(r.opciones.length >= 4, `${juego.id} ${id}: al menos 4 opciones`);
    assert.equal(new Set(r.opciones).size, r.opciones.length, `${juego.id} ${id}: sin repetidas`);
    assert.ok(r.correcta >= 0 && r.correcta < r.opciones.length, `${juego.id} ${id}: la correcta está`);
  }
};

test('trunk 802.1Q: nativa sin etiqueta, permitidas y nativas distintas', () => {
  const t = { nativa: 1, permitidas: [1, 10, 20] };
  assert.equal(porTrunk(10, t), 10);
  assert.equal(porTrunk(1, t), 0, 'la nativa va sin etiqueta');
  assert.equal(porTrunk(30, t), null, 'no permitida: no sale');
  assert.equal(alRecibir(0, { nativa: 99, permitidas: [10, 99] }), 99, 'sin etiqueta cae en la nativa del que recibe');
  assert.equal(alRecibir(20, { nativa: 1, permitidas: [1, 10] }), null);
  assert.deepEqual(cruzar(1, t, { nativa: 99, permitidas: [1, 99] }), { tag: 0, llega: 99 }, 'salto de VLAN por nativas distintas');
});

test('filtros de Wireshark: ip.addr, puertos por protocolo, ! y &&', () => {
  const dns = { src: '10.0.0.5', dst: '192.0.2.10', proto: 'udp', sport: 50000, dport: 53, flags: '' };
  const synack = { src: '192.0.2.10', dst: '10.0.0.5', proto: 'tcp', sport: 443, dport: 50001, flags: 'SA' };
  assert.ok(cumple({ campo: 'ip.addr', v: '10.0.0.5' }, synack), 'ip.addr mira el destino también');
  assert.ok(!cumple({ campo: 'tcp.port', v: 53 }, dns), 'tcp.port no ve un DNS por UDP');
  assert.ok(cumple({ campo: 'udp.port', v: 53 }, dns));
  assert.ok(cumple({ campo: 'tcp.flags.syn' }, synack), 'el SYN+ACK tiene SYN');
  assert.ok(!cumple({ campo: 'tcp.dstport', v: 443 }, synack), 'en la vuelta el 443 es el origen');
  const f = { y: [{ campo: 'ip.addr', v: '10.0.0.5' }, { no: { campo: 'proto', v: 'udp' } }] };
  assert.ok(cumple(f, synack) && !cumple(f, dns));
  assert.equal(texto(f), 'ip.addr == 10.0.0.5 && !(udp)');
  assert.equal(texto({ y: [{ o: [{ campo: 'proto', v: 'tcp' }, { campo: 'proto', v: 'icmp' }] }, { campo: 'ip.src', v: '10.0.0.5' }] }), '(tcp || icmp) && ip.src == 10.0.0.5');
  assert.equal(nombrar([true, false, true, false]), 'El 1 y el 3');
  assert.equal(nombrar([false, false, false, false]), 'Ninguno');
});

test('IKEv2: el primer desacuerdo decide el intercambio (RFC 7296 §1.2)', () => {
  const n = { ike: 'A', psk: 'k', esp: 'E', local: '10.1.0.0/24', remota: '10.2.0.0/24' };
  const s = { ...n, local: n.remota, remota: n.local };
  assert.equal(diagnosticar(n, s), 'ok');
  assert.equal(diagnosticar(n, s, { bloqueado: true }), 'sin-respuesta');
  assert.equal(diagnosticar(n, { ...s, ike: 'B', psk: 'x' }), 'init', 'IKE_SA_INIT va antes que IKE_AUTH');
  assert.equal(diagnosticar(n, { ...s, psk: 'x', esp: 'F' }), 'auth');
  assert.equal(diagnosticar(n, { ...s, esp: 'F' }), 'child-esp');
  assert.equal(diagnosticar(n, { ...s, local: '10.2.0.0/16' }), 'child-ts');
  assert.equal(diagnosticar(n, { ...n }), 'child-ts', 'los selectores tienen que ir en espejo');
});

test('VRF: se busca solo en la tabla de la interfaz de entrada (RFC 4364 §3.1)', () => {
  const r = { vrfDe: { eth1: 'A', eth2: 'B' }, tablas: {
    A: [{ red: '10.0.0.0', p: 24, salto: 'eth1' }], B: [{ red: '10.0.0.0', p: 24, salto: 'eth2' }, { red: '0.0.0.0', p: 0, salto: 'eth0' }],
    global: [{ red: '0.0.0.0', p: 0, salto: 'eth0' }] } };
  assert.equal(buscar(r, 'eth1', '10.0.0.5').ruta.salto, 'eth1');
  assert.equal(buscar(r, 'eth2', '10.0.0.5').ruta.salto, 'eth2', 'misma red, otra VRF');
  assert.equal(buscar(r, 'eth1', '8.8.8.8').ruta, null, 'A no tiene default: descarta');
  assert.equal(buscar(r, 'eth0', '10.0.0.5').vrf, 'global');
});

test('rondas de los juegos nuevos: VLAN, filtros, IKE y VRF', () => {
  for (const j of [vlanJuego, filtrosJuego, ikeJuego, vrfJuego]) rondasValidas(j);
  // En difícil del juego de VLAN aparece el salto por nativas distintas
  let salto = false;
  for (let i = 0; i < 300 && !salto; i++) salto = vlanJuego.generar('dificil').explicacion.includes('no coinciden');
  assert.ok(salto);
});
