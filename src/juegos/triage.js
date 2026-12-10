// Juego U8: Triage de alertas. Logs inventados "estilo Zeek y Suricata" (no se copian ejemplos de la documentación
// de Suricata, CC BY-NC). Los veredictos siguen NIST SP 800-94 §2.2 (falso positivo) y SP 800-61r3 RS.MA-02 (triage):
// primero se decide si lo que dice la alerta pasó y después si tuvo impacto. Direcciones de documentación (RFC 5737).
import { azar, elegir, mezclar, esc } from '../nucleo.js';

export const VEREDICTOS = [
  'Falso positivo: lo que describe la alerta no pasó; se cierra como FP y se ajusta la regla',
  'Verdadero sin impacto: pasó, pero no tuvo éxito; se documenta y se cierra',
  'Escalar: hay señales de que tuvo éxito; se abre un caso',
];
const [FP, CERRAR, ESCALAR] = [0, 1, 2];

// Puro: el veredicto a partir de los hechos del caso.
export function decidir(h) {
  switch (h.tipo) {
    case 'escaneo': return h.interno ? ESCALAR : CERRAR; // un equipo propio que escanea ya está comprometido o mal usado
    case 'web': return h.status === 200 ? ESCALAR : CERRAR;
    case 'ssh': return h.exitoso ? ESCALAR : CERRAR;
    case 'dns': return h.antivirus ? FP : ESCALAR;
    case 'beacon': return h.conocido ? FP : ESCALAR;
    case 'exe': return h.actualizaciones ? FP : ESCALAR;
    default: throw new Error(h.tipo);
  }
}

const rot13 = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
const ext = () => `${elegir(['192.0.2', '198.51.100', '203.0.113'])}.${2 + azar(250)}`;
const int = (red) => `10.1.${red}.${2 + azar(250)}`;
const uid = () => 'C' + Array.from({ length: 11 }, () => elegir('ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789')).join('');
const hora = (s) => `08:${String(10 + Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
const json = (o) => esc(JSON.stringify(o).replace(/,"/g, ', "'));

// Cada generador devuelve { h (hechos), alerta, lineas: [{ log, o }], pista, porque }.
const CASOS = {
  escaneo() {
    const interno = azar(2) === 1, src = interno ? int(20) : ext(), dst = interno ? '10.1.20.0/24' : int(10);
    const lineas = [3389, 445, 22, 23].map((p, i) => ({ log: 'conn', o: { ts: hora(5 + i), uid: uid(), 'id.orig_h': src, 'id.resp_h': interno ? `10.1.20.${10 + i * 7}` : dst, 'id.resp_p': p, proto: 'tcp', conn_state: elegir(['S0', 'REJ']), history: 'S', orig_bytes: 0, resp_bytes: 0 } }));
    return { h: { tipo: 'escaneo', interno }, alerta: `Escaneo de puertos desde ${src} hacia ${dst}`, lineas,
      pista: 'Mirá de dónde sale el escaneo: ¿es una dirección de Internet o de la red propia?',
      porque: interno ? `El origen ${src} es un equipo de la red propia (10.1.0.0/16). Un escaneo interno no es ruido de Internet: el equipo puede estar comprometido y buscando a dónde moverse. Hay que mirarlo.` : `Escaneos desde Internet hay todo el tiempo. Todas las conexiones quedaron en S0 (sin respuesta) o REJ (rechazadas): no se abrió nada. Es real, pero sin impacto: se anota y se cierra.` };
  },
  web() {
    const status = elegir([200, 404, 403, 404]), src = ext(), dst = int(10), u = uid();
    const uri = elegir(['/../../etc/passwd', '/cgi-bin/.%2e/.%2e/bin/sh', '/index.php?id=1%27%20OR%201=1--']);
    return { h: { tipo: 'web', status }, alerta: `Intento de ataque web (${uri.includes('OR') ? 'inyección SQL' : 'path traversal'}) desde ${src} hacia ${dst}:80`,
      lineas: [{ log: 'conn', o: { ts: hora(20), uid: u, 'id.orig_h': src, 'id.resp_h': dst, 'id.resp_p': 80, conn_state: 'SF', history: 'ShADadFf', orig_bytes: 180 + azar(60), resp_bytes: status === 200 ? 2000 + azar(3000) : 200 + azar(100) } },
        { log: 'http', o: { ts: hora(20), uid: u, method: 'GET', host: dst, uri, status_code: status, resp_mime_types: status === 200 ? ['text/plain'] : ['text/html'] } }],
      pista: 'El ataque llegó, eso ya lo sabés. ¿Qué contestó el servidor?',
      porque: status === 200 ? `El servidor contestó 200 con más de 2000 bytes:el pedido malicioso pudo haber funcionado. No se cierra sin revisar qué devolvió el servidor (la captura completa o los logs del propio servidor).` : `El servidor contestó ${status} con una respuesta chica: el ataque existió pero no encontró nada. Se documenta (y se puede bloquear el origen) y se cierra.` };
  },
  ssh() {
    const exitoso = azar(2) === 1, src = ext(), dst = int(10);
    const fallidos = [0, 1, 2].map((i) => ({ log: 'conn', o: { ts: hora(30 + i), uid: uid(), 'id.orig_h': src, 'id.resp_h': dst, 'id.resp_p': 22, conn_state: 'SF', duration: 2.1 + i / 10, orig_bytes: 1900 + azar(100), resp_bytes: 2300 + azar(100) } }));
    const ultima = exitoso ? { ts: hora(55), uid: uid(), 'id.orig_h': src, 'id.resp_h': dst, 'id.resp_p': 22, conn_state: 'SF', duration: 1840 + azar(600), orig_bytes: 48210 + azar(5000), resp_bytes: 3104000 + azar(900000) }
      : { ts: hora(55), uid: uid(), 'id.orig_h': src, 'id.resp_h': dst, 'id.resp_p': 22, conn_state: 'SF', duration: 2.2, orig_bytes: 1950, resp_bytes: 2340 };
    return { h: { tipo: 'ssh', exitoso }, alerta: `Fuerza bruta de SSH: 214 conexiones en 3 minutos desde ${src} hacia ${dst}:22`,
      lineas: [...fallidos, { log: 'conn', o: ultima }],
      pista: 'Los intentos fallidos se parecen todos. ¿La última conexión se parece a las demás?',
      porque: exitoso ? `Las conexiones cortas (unos 2 s, 2 kB) son intentos de contraseña rechazados. La última dura más de media hora y mueve megabytes: alguien entró. Es un incidente.` : `Todas las conexiones son iguales: unos 2 s y 2 kB, el tamaño de un intento rechazado. Ninguna se quedó abierta. Fuerza bruta real, sin éxito: se cierra y se puede bloquear el origen.` };
  },
  dns() {
    const antivirus = azar(2) === 1, src = int(20), u = uid();
    const nombres = antivirus ? ['www.google.com', 'www.facebook.com', 'www.wikipedia.org'].map((n) => `${rot13(n)}.j.02.rep.antivirus-ejemplo.net`)
      : Array.from({ length: 3 }, () => `${Array.from({ length: 40 }, () => elegir('abcdef0123456789')).join('')}.cdn-sync-ejemplo.net`);
    return { h: { tipo: 'dns', antivirus }, alerta: `Posible túnel DNS: muchas consultas TXT con subdominios largos desde ${src}`,
      lineas: nombres.map((q, i) => ({ log: 'dns', o: { ts: hora(40 + i), uid: u, 'id.orig_h': src, 'id.resp_h': '10.1.0.53', query: q, qtype_name: 'TXT', rcode_name: 'NOERROR' } })),
      contexto: 'Inventario: todas las PC tienen el antivirus corporativo, que consulta la reputación de los sitios a rep.antivirus-ejemplo.net.',
      pista: 'Leé los subdominios. ¿Son al azar o esconden algo que se puede leer?',
      porque: antivirus ? `Los subdominios son nombres de sitios en ROT13 (jjj.tbbtyr.pbz es www.google.com) bajo el dominio del antivirus del inventario: el antivirus consulta la reputación de cada sitio que se visita. La regla acertó con la forma, no con la intención. Falso positivo: se agrega una excepción para ese dominio.` : `Los subdominios son 40 caracteres hexadecimales al azar, siempre distintos, hacia un dominio que no está en el inventario: es la forma de sacar datos de a pedazos por DNS. Hay que escalar.` };
  },
  beacon() {
    const conocido = azar(2) === 1, src = int(20), dst = conocido ? '10.1.0.10' : ext(), p = conocido ? 123 : 443;
    const cada = 60 + azar(4) * 30;
    return { h: { tipo: 'beacon', conocido }, alerta: `Conexiones periódicas (cada ${cada} s) desde ${src} hacia ${dst}:${p}`,
      lineas: [0, 1, 2].map((i) => ({ log: 'conn', o: { ts: hora(i * cada), uid: uid(), 'id.orig_h': src, 'id.resp_h': dst, 'id.resp_p': p, proto: conocido ? 'udp' : 'tcp', service: conocido ? 'ntp' : 'ssl', conn_state: 'SF', orig_bytes: conocido ? 48 : 517, resp_bytes: conocido ? 48 : 1290 } })),
      contexto: `Inventario: 10.1.0.10 es el servidor NTP interno; 10.1.0.53, el DNS interno. ${conocido ? '' : `${dst} no aparece en ninguna lista.`}`,
      pista: 'Muchas cosas legítimas se repiten a intervalos fijos. ¿A quién le habla y por qué puerto?',
      porque: conocido ? `Es el servidor NTP del inventario por UDP 123 con 48 bytes de ida y de vuelta: la PC sincroniza el reloj. Periódico no quiere decir malo. Falso positivo.` : `Una PC que cada ${cada} s abre una conexión cifrada a una dirección de Internet que nadie conoce, siempre con los mismos tamaños, tiene la forma de un malware que “llama a casa” (beaconing). Se escala.` };
  },
  exe() {
    const actualizaciones = azar(2) === 1, src = int(20), u = uid();
    const host = actualizaciones ? 'updates.proveedor-ejemplo.com' : ext();
    return { h: { tipo: 'exe', actualizaciones }, alerta: `Descarga de un ejecutable de Windows por HTTP en ${src}`,
      lineas: [{ log: 'http', o: { ts: hora(15), uid: u, 'id.orig_h': src, method: 'GET', host, uri: actualizaciones ? '/win/agente-7.4.2.exe' : '/a/inv.exe', status_code: 200, user_agent: actualizaciones ? 'AgenteProveedor/7.4' : 'Microsoft BITS/7.8', resp_mime_types: ['application/x-dosexec'] } }],
      contexto: 'Inventario: el agente de gestión de las PC se actualiza solo desde updates.proveedor-ejemplo.com.',
      pista: '¿De dónde se bajó: de un nombre conocido o de una dirección IP pelada?',
      porque: actualizaciones ? `Lo bajó el agente de gestión desde su servidor de actualizaciones, el que figura en el inventario. La regla “ejecutable por HTTP” se cumple, pero lo que sugiere (malware) no. Falso positivo con excepción documentada.` : `Un ejecutable pedido a una IP, sin nombre de dominio, con un nombre de archivo corto: así llegan muchas segundas etapas de malware. Se escala y se revisa el equipo.` };
  },
};

const ruido = () => { const [h, p] = elegir([['10.1.0.53', 53], ['10.1.0.10', 123]]); return { log: 'conn', o: { ts: hora(azar(59)), uid: uid(), 'id.orig_h': int(20), 'id.resp_h': h, 'id.resp_p': p, proto: 'udp', conn_state: 'SF', orig_bytes: 40 + azar(30), resp_bytes: 60 + azar(80) } }; };

export function generar(nivel) {
  const c = CASOS[elegir(Object.keys(CASOS))]();
  const lineas = nivel === 'dificil' ? mezclar([...c.lineas, ruido(), ruido()]) : c.lineas;
  const correcta = decidir(c.h);
  return {
    html: `<p><strong>Alerta:</strong> ${esc(c.alerta)}</p>
${c.contexto ? `<p><em>${esc(c.contexto)}</em></p>` : ''}
<pre class="log">${lineas.map((l) => `<span class="c">${l.log}.log</span> ${json(l.o)}`).join('\n')}</pre>
${nivel === 'facil' ? `<p><em>Pista: ${esc(c.pista)}</em></p>` : ''}<p>¿Qué hacés con la alerta?</p>`,
    opciones: VEREDICTOS, correcta,
    explicacion: `<p>${esc(c.porque)}</p><p>El orden del triage: ¿pasó lo que dice la alerta? Si no, falso positivo. Si pasó, ¿tuvo éxito o impacto? Si no, se documenta y se cierra; si sí o si no se puede descartar, se escala.</p>`,
  };
}

export const triageJuego = {
  id: 'triage',
  titulo: 'Triage de alertas',
  intro: 'Llega una alerta con unas líneas de log estilo Zeek. Decidí: falso positivo, verdadero sin impacto o escalar. En fácil hay una pista; en medio no; en difícil se mezclan líneas de otros equipos y tenés que separar lo que importa. Los logs son inventados y usan direcciones de documentación.',
  niveles: [{ id: 'facil', nombre: 'Fácil: con pista' }, { id: 'medio', nombre: 'Medio: solo los logs' }, { id: 'dificil', nombre: 'Difícil: con ruido' }],
  generar,
};
