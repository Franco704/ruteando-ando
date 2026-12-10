// Unidad 5, lección 3. RFC 5905 resumida (estratos, modos, las cuatro marcas de tiempo, offset y delay, seguridad);
// NTP de The Ultimate PCAP leído con tshark (solo campos). Comandos IOS a verificar; comandos de sistema sin fuente.
export const ntp = {
  id: 'ntp',
  unidad: 5,
  title: 'NTP: todos con la misma hora',
  keywords: 'ntp network time protocol hora reloj sincronizacion estrato stratum 1 2 16 servidor primario gps dcf77 offset delay retardo marcas de tiempo t1 t2 t3 t4 udp 123 modo cliente servidor poll reference id ntp server ntp master show ntp associations status chrony timedatectl',
  tldr: 'Cada equipo tiene su reloj y cada reloj se desvía. NTP los ajusta contra servidores organizados en estratos, desde un reloj de referencia (GPS, radio) hacia abajo. Con cuatro marcas de tiempo calcula cuánto atrasa o adelanta el reloj, descontando lo que tarda la red.',
  goals: [
    'Explicar para qué hace falta la misma hora en todos los equipos de una red.',
    'Leer el estrato de un servidor y entender la jerarquía de NTP.',
    'Calcular el desfase (offset) y el retardo (delay) con las cuatro marcas de tiempo.',
    'Configurar un router como cliente NTP y comprobar que sincronizó.',
  ],
  body: `
<h2>El problema</h2>
<p>A las 03:12 un firewall registra una conexión rara; a las 03:09 el switch registra que un puerto se levantó; a las 03:15 el servidor registra un acceso. ¿Qué pasó primero? Si cada equipo tiene su propia hora, no se sabe. Los relojes de los equipos se desvían segundos por día, y además están los que nunca se pusieron en hora. Sin una hora común no se puede armar una línea de tiempo, y también fallan cosas que dependen de la hora: certificados que todavía “no son válidos”, autenticaciones con tiempo de vida, tareas programadas.</p>

<h2>Cómo funciona</h2>
<h3>Estratos: la hora baja en cascada</h3>
<p>Arriba de todo hay un <strong>reloj de referencia</strong>: un receptor GPS, una radio horaria, un reloj atómico. El servidor conectado directo a esa referencia es de <strong>estrato 1</strong> (servidor primario). Los que se sincronizan con uno de estrato 1 son de estrato 2, y así: cada salto suma uno. El estrato <strong>16</strong> significa “sin sincronizar”. Un estrato bajo no quiere decir “más exacto”, sino “más cerca de la referencia”.</p>
<p>NTP va por <strong>UDP al puerto 123</strong> (de los dos lados). En el caso típico, el equipo habla en <strong>modo cliente</strong> (3) y el servidor responde en <strong>modo servidor</strong> (4). Un cliente consulta a varios servidores a la vez y descarta a los que dan una hora muy distinta del resto: así un servidor roto no arrastra a todos.</p>

<h3>Cuatro marcas de tiempo</h3>
<p>El problema de preguntar la hora por la red es que la respuesta llega tarde: cuando el cliente la lee, ya pasó el tiempo del viaje. NTP lo resuelve anotando cuatro momentos:</p>
<pre>T1  el cliente manda la consulta       (según el reloj del cliente)
T2  el servidor la recibe              (según el reloj del servidor)
T3  el servidor manda la respuesta     (según el reloj del servidor)
T4  el cliente recibe la respuesta     (según el reloj del cliente)

retardo  δ = (T4 − T1) − (T3 − T2)          ida y vuelta, sin lo que tardó el servidor
desfase  θ = [(T2 − T1) + (T3 − T4)] / 2     cuánto tiene que corregir el cliente</pre>
<p>Un ejemplo con números redondos. El cliente manda a las 10:00:00,000 (T1). El servidor la recibe a las 10:00:00,130 (T2) y responde a las 10:00:00,131 (T3). La respuesta llega a las 10:00:00,041 según el cliente (T4).</p>
<pre>δ = (41 − 0) − (131 − 130) = 40 ms                 20 ms de ida y 20 de vuelta
θ = [(130 − 0) + (131 − 41)] / 2 = (130 + 90) / 2 = 110 ms
→ el reloj del cliente atrasa 110 ms</pre>
<p>La cuenta supone que la ida y la vuelta tardan lo mismo. Si no (un enlace cargado en un solo sentido), el error puede llegar a la mitad de esa diferencia. Por eso conviene un servidor cercano.</p>
<p>La respuesta también lleva la marca T1 que mandó el cliente. Si no coincide con la que el cliente anotó, el paquete se descarta: una respuesta falsa o repetida tiene que adivinar ese valor.</p>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) trae NTP real. Un intercambio por IPv6, en los paquetes 5080 y 5081:</p>
<pre>5080  2003:51:6012:121::10 :123 → 2003:51:6012:110::dcf7:123 :123
      NTPv4, modo 3 (cliente), estrato 2, intervalo de consulta 2^10 = 1024 s
      T1 (transmit) 20:01:57,259984821

5081  2003:51:6012:110::dcf7:123 :123 → 2003:51:6012:121::10 :123
      NTPv4, modo 4 (servidor), estrato 1, reference ID "DCFa": radio DCF77
      origin   20:01:57,259984821     <span class="c">= T1 del cliente: así se reconoce la respuesta</span>
      receive  20:01:57,259724738     <span class="c">T2</span>
      transmit 20:01:57,260059170     <span class="c">T3: el servidor tardó 0,33 ms en contestar</span></pre>
<ul>
  <li>El servidor es de <strong>estrato 1</strong>: tiene un receptor de DCF77, la señal horaria de radio que se emite desde Alemania. El cliente, de estrato 2, se sincroniza con él.</li>
  <li><strong>T2 es anterior a T1</strong>: según los relojes, la consulta llegó 0,26 ms antes de salir. Imposible, salvo que el reloj del cliente esté adelantado por lo menos eso. Es justo lo que NTP corrige.</li>
  <li>Más adelante, otro equipo (192.168.121.40, NTPv3, estrato 3) le pregunta a servidores públicos de estrato 2. El estrato que anuncia el cliente es el suyo: un cliente también puede ser servidor de otros.</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">IOS: el router como cliente</span>
R1(config)# ntp server 192.168.10.5
R1(config)# clock timezone ART -3          <span class="c">la zona horaria es aparte: NTP reparte UTC</span>
R1# show ntp associations                  <span class="c">servidores, estrato, retardo y desfase; * = el elegido</span>
R1# show ntp status                        <span class="c">"Clock is synchronized, stratum 3..."</span>
R1# show clock detail

<span class="c">IOS: el router como servidor de la red, aunque no tenga a quién preguntarle</span>
R1(config)# ntp master 4</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer.</p></div>
<pre><span class="c">Linux</span>
timedatectl                 <span class="c">"System clock synchronized: yes"</span>
chronyc sources -v          <span class="c">servidores, estrato y desfase (si usa chrony)</span>
<span class="c">Windows</span>
w32tm /query /status</pre>
<div class="note verificar sin-fuente"><p>Comandos de Linux y Windows sin fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Sin hora no hay línea de tiempo.</strong> Antes de correlacionar logs de equipos distintos, hay que saber si estaban sincronizados y en qué zona horaria escribe cada uno. Un desfase de minutos cambia el orden de los hechos.</li>
  <li><strong>Mover la hora es un ataque.</strong> Quien logra cambiar la hora de un equipo puede hacer vencer certificados, reutilizar credenciales con tiempo de vida o desordenar los logs. RFC 5905 lo dice: sin autenticación, un intruso puede inyectar horas falsas, y la autenticación tampoco garantiza que la hora sea correcta.</li>
  <li><strong>Un servidor NTP abierto.</strong> Un servidor que responde a cualquiera puede usarse para amplificar ataques: respuestas grandes a consultas chicas con origen falsificado.</li>
</ul>
<div class="note verificar sin-fuente"><p>La amplificación con NTP no tiene fuente en la carpeta.</p></div>

<h2>La RFC</h2>
<p>RFC 5905 define NTP versión 4. §3 describe los modos (cliente y servidor, simétrico, broadcast); §7.2 fija el puerto 123 y el estrato máximo 16; §7.3 describe la cabecera: Leap Indicator, versión, modo (con su tabla de valores), estrato (0 sin especificar, 1 primario, 2 a 15 secundario, 16 sin sincronizar), intervalo de consulta y las marcas de tiempo. §8 explica el intercambio de las cuatro marcas, las fórmulas de desfase y retardo y el chequeo de la marca de origen contra respuestas falsas o repetidas. §15 trata la seguridad.</p>
`,
  quiz: [
    { q: '¿Qué significa que un servidor NTP sea de estrato 1?', o: ['Que es el más exacto del mundo', 'Que está conectado directo a un reloj de referencia (GPS, radio)', 'Que tiene un solo cliente', 'Que no está sincronizado'], a: 1,
      e: 'Estrato 2 se sincroniza con uno de estrato 1, y así hacia abajo. 16 es “sin sincronizar”.' },
    { q: 'T1 = 0 ms, T2 = 70 ms, T3 = 72 ms, T4 = 22 ms. ¿Cuál es el retardo de ida y vuelta?', o: ['22 ms', '20 ms', '72 ms', '50 ms'], a: 1,
      e: 'δ = (T4 − T1) − (T3 − T2) = 22 − 2 = 20 ms.' },
    { q: 'Con los mismos valores (T1 = 0, T2 = 70, T3 = 72, T4 = 22, en ms), ¿cuánto se desvía el reloj del cliente?', o: ['Adelanta 60 ms', 'Atrasa 60 ms', 'Atrasa 70 ms', 'Está bien'], a: 1,
      e: 'θ = [(70 − 0) + (72 − 22)] / 2 = (70 + 50) / 2 = 60 ms: el cliente tiene que sumar 60 ms.' },
    { q: '¿Qué supone NTP al calcular el desfase?', o: ['Que el servidor no tarda nada', 'Que la ida y la vuelta tardan lo mismo', 'Que no hay pérdida de paquetes', 'Que los dos relojes están en la misma zona horaria'], a: 1,
      e: 'Si el camino es asimétrico, el error puede llegar a la mitad de la diferencia.' },
    { q: 'En la captura, T2 (cuando el servidor recibe) es 0,26 ms anterior a T1 (cuando el cliente envía). ¿Qué indica?', o: ['Que el paquete viajó hacia atrás en el tiempo', 'Que el reloj del cliente va adelantado', 'Que el servidor está roto', 'Que es una respuesta falsa'], a: 1,
      e: 'Ningún paquete llega antes de salir: el reloj del cliente marca más tarde de lo que es.' },
    { q: 'Tenés que armar la línea de tiempo de un incidente con logs de un firewall, un switch y un servidor. ¿Qué verificás primero?', o: ['El modelo de cada equipo', 'Que estuvieran sincronizados por NTP y en qué zona horaria escribe cada uno', 'Las contraseñas', 'La versión de syslog'], a: 1,
      e: 'Sin eso, el orden de los hechos puede estar mal.' },
    { q: '¿Cómo descarta NTP una respuesta que no corresponde a su consulta?', o: ['Por la MAC del servidor', 'La respuesta trae la marca T1 del cliente; si no coincide con la que anotó, la descarta', 'Por el estrato', 'No la descarta'], a: 1,
      e: 'RFC 5905 §8: el chequeo de la marca de origen.' },
  ],
  sources: [
    { title: 'RFC 5905, Network Time Protocol Version 4', ref: '30-rfc/rfc5905.txt', url: 'https://www.rfc-editor.org/rfc/rfc5905',
      points: ['§3: modos; §7.2: puerto 123 y MAXSTRAT 16; §7.3: cabecera, tablas de modo y estrato.', '§8: las cuatro marcas, desfase θ y retardo δ, chequeo de la marca de origen.', '§15: seguridad, horas falsas y autenticación.'] },
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 5080 y 5081 (cliente de estrato 2 y servidor de estrato 1 con DCF77) y 2319 a 2622 (NTPv3), leídos con tshark.'] },
  ],
};
