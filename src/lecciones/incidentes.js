// Unidad 8, lección 5 (cierra la unidad: lleva la tarea). NIST SP 800-61r3 (definiciones, §2.1 ciclo de vida con las
// funciones del CSF 2.0, tabla 3: DE.AE, RS.MA, RS.AN, RS.MI, RC.RP) y NIST SP 800-94 (§2.2), resumidas; recorrido de
// casos de Security Onion (Alerts, Cases; CC BY 4.0). La tarea usa logs inventados "estilo Zeek y Suricata" con
// direcciones de documentación (RFC 5737); no se copian ejemplos de la documentación de Suricata.
export const incidentes = {
  id: 'incidentes',
  unidad: 8,
  title: 'Respuesta a incidentes',
  keywords: 'incidente evento evento adverso respuesta a incidentes nist 800-61r3 csf 2.0 govern identify protect detect respond recover triage priorizar escalar elevar contencion erradicacion recuperacion lecciones aprendidas indicadores de compromiso ioc ttp cadena de custodia linea de tiempo magnitud alcance informe posterior idps soc caso',
  tldr: 'No toda alerta es un incidente. Un incidente se declara cuando lo observado cumple criterios definidos de antemano; desde ahí se analiza (qué pasó, en qué orden, hasta dónde llegó), se contiene, se erradica y se recupera, dejando registro de cada paso. NIST SP 800-61r3 ordena todo eso con las seis funciones del CSF 2.0.',
  goals: [
    'Distinguir evento, evento adverso e incidente.',
    'Ubicar las etapas clásicas (preparación, detección y análisis, contención, erradicación y recuperación, actividad posterior) en las funciones del CSF 2.0.',
    'Hacer un triage: validar, estimar severidad y urgencia, categorizar, escalar.',
    'Armar una línea de tiempo con evidencia y proponer la contención inicial sin destruir pruebas.',
  ],
  body: `
<h2>El problema</h2>
<p>El SOC tiene 300 alertas en la cola. La mayoría son ruido, algunas son ataques que no funcionaron y, con suerte, ninguna es un intruso adentro. Si una lo es, cada hora cuenta: el atacante sigue moviéndose. Hace falta un método para decidir rápido cuál importa, y otro para actuar sin empeorar las cosas, por ejemplo apagando el servidor y borrando de paso la evidencia.</p>

<h2>Cómo funciona</h2>
<h3>Evento, evento adverso, incidente</h3>
<p>NIST SP 800-61r3 separa tres cosas:</p>
<ul>
  <li>Un <strong>evento</strong> es cualquier cosa observable: un inicio de sesión, una actualización instalada, una consulta DNS.</li>
  <li>Un <strong>evento adverso</strong> es uno con consecuencias negativas, por la causa que sea (un ataque, un corte de luz).</li>
  <li>Un <strong>incidente</strong> de ciberseguridad es algo que pone en riesgo real o inminente la confidencialidad, la integridad o la disponibilidad de la información o de los sistemas, o que viola (o está por violar) la ley o las políticas de seguridad o de uso aceptable.</li>
</ul>
<p>Una alerta de Suricata es un evento que alguien tiene que analizar. Recién cuando lo analizado cumple los <strong>criterios de incidente</strong> que la organización definió de antemano, se declara el incidente (DE.AE-08).</p>

<h3>El ciclo de vida, antes y ahora</h3>
<p>La versión anterior de la guía (800-61r2, de 2012) dibujaba un círculo de cuatro etapas: preparación; detección y análisis; contención, erradicación y recuperación; actividad posterior al incidente. Era razonable cuando los incidentes eran raros y se resolvían en uno o dos días. La revisión 3 (2025) dice que hoy son frecuentes, duran semanas o meses y no pueden ser tarea de un equipo aparte: los ordena con las seis funciones del <strong>CSF 2.0</strong>.</p>
<div class="table-wrap"><table>
  <tr><th>Función del CSF 2.0</th><th>Qué abarca</th><th>Etapa del modelo viejo</th></tr>
  <tr><td>Gobernar (GV), Identificar (ID), Proteger (PR)</td><td>Política, inventario, riesgos, protecciones</td><td>Preparación</td></tr>
  <tr><td>Detectar (DE)</td><td>Monitoreo continuo y análisis de eventos adversos</td><td>Detección y análisis</td></tr>
  <tr><td>Responder (RS)</td><td>Gestionar, analizar, comunicar y mitigar el incidente</td><td>Contención y erradicación</td></tr>
  <tr><td>Recuperar (RC)</td><td>Restaurar sistemas y operación</td><td>Recuperación</td></tr>
  <tr><td>Identificar: mejora (ID.IM)</td><td>Lecciones aprendidas, en todo momento</td><td>Actividad posterior</td></tr>
</table></div>
<p>El cambio de fondo: las lecciones aprendidas se comparten apenas aparecen, no al final.</p>

<h3>Detectar: del evento al incidente</h3>
<ul>
  <li><strong>Monitorear</strong> redes y servicios (incluidos DNS y BGP), actividad de usuarios y proveedores, y <strong>ajustar</strong> las herramientas para que los falsos positivos y negativos sean aceptables (DE.CM).</li>
  <li><strong>Correlacionar</strong> varias fuentes: mandar los logs a pocos servidores centrales y usar un SIEM para juntar piezas relacionadas (DE.AE-03).</li>
  <li><strong>Sumar contexto</strong>: el inventario de equipos e inteligencia de amenazas actualizada (DE.AE-07). Que 10.1.0.10 sea el servidor NTP es lo que convierte una “conexión periódica” en un falso positivo.</li>
</ul>

<h3>Responder</h3>
<ol>
  <li><strong>Triage</strong> (RS.MA-02): una primera revisión para confirmar que hay un incidente y estimar severidad y urgencia.</li>
  <li><strong>Categorizar y priorizar</strong> (RS.MA-03): tipo (filtración de datos, ransomware, toma de una cuenta, denegación de servicio) y prioridad según alcance, impacto probable, urgencia y recursos. Factores típicos: qué tan crítico es el equipo, qué datos toca y en qué etapa está el ataque.</li>
  <li><strong>Escalar o elevar</strong> (RS.MA-04): escalar es sumar recursos o tiempo; elevar es involucrar a un nivel más alto de la dirección.</li>
  <li><strong>Analizar</strong> (RS.AN): reconstruir la <strong>secuencia de eventos</strong> y qué equipos participaron en cada uno, buscar la causa raíz y estimar la <strong>magnitud</strong>: buscar indicadores de compromiso también en los equipos que no se sabe si fueron afectados. Subestimarla deja al atacante trabajando en otro lado.</li>
  <li><strong>Registrar todo</strong> (RS.AN-06 y 07): cada acción y cada hallazgo, preservando la integridad y el origen de los datos; para evidencia formal, con cadena de custodia.</li>
  <li><strong>Contener y erradicar</strong> (RS.MI): contener es impedir que se extienda (aislar un equipo, bloquear una IP, deshabilitar una cuenta); erradicar es sacar lo que dejó el atacante (malware, cuentas, accesos persistentes) y cerrar las vulnerabilidades que usó.</li>
</ol>

<h3>Recuperar</h3>
<p>Restaurar en el orden que importa para el negocio, <strong>verificar los respaldos antes de usarlos</strong> (pueden estar comprometidos), comprobar que lo restaurado está limpio y que se corrigió la causa raíz, y cerrar con un <strong>informe posterior</strong>: qué pasó, qué se hizo y qué se aprendió (RC.RP).</p>

<h3>Dónde entra el IDPS</h3>
<p>NIST SP 800-94 ubica al IDS o IPS al principio de todo: detecta y avisa, registra lo que vio para los que responden y, si es un IPS, puede cortar una sesión, bloquear un origen o reconfigurar un firewall. En Security Onion, el recorrido es el mismo: en la página de alertas el analista <strong>reconoce</strong> (descarta de la cola) o <strong>escala</strong> a un caso; en el caso se asignan analistas, se agregan comentarios, adjuntos y observables, y se documenta toda la investigación hasta cerrarlo.</p>

<h2>Comandos</h2>
<pre>date -u -d @1591367999.430166                       <span class="c">un ts de Zeek a hora UTC</span>
jq -c 'select(.["id.orig_h"] == "10.1.10.5")' conn.log  <span class="c">todo lo que inició un equipo</span>
cat conn.log dns.log http.log | jq -s -c 'sort_by(.ts)[]'  <span class="c">una línea de tiempo con varios logs</span>
sha256sum evidencia.pcap &gt; evidencia.pcap.sha256    <span class="c">el hash, antes de tocar nada</span></pre>
<div class="note verificar sin-fuente"><p>Los comandos de esta sección (<code>date</code>, <code>jq -s</code>, <code>sha256sum</code>) no tienen fuente en la carpeta, salvo la conversión de <code>ts</code> con <code>date</code>, que aparece en la documentación de Zeek: comprobalos con su <code>man</code>.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Evidencia antes que limpieza.</strong> Apagar un servidor comprometido borra la memoria; reinstalarlo borra el disco. Primero se aísla de la red (contención) y se guarda lo que se pueda; después se limpia.</li>
  <li><strong>El primer equipo casi nunca es el único.</strong> Con un indicador en la mano (una IP, un dominio, un hash, un usuario), se busca en todos los logs de todos los equipos: es estimar la magnitud.</li>
  <li><strong>Hora UTC y fuente en cada línea.</strong> Una línea de tiempo mezcla Zeek, Suricata, el firewall y el servidor. Si cada uno tiene su zona horaria o su reloj corrido (la unidad 5 y el NTP), la secuencia sale mal.</li>
  <li><strong>Escribir para otro.</strong> El informe lo lee alguien que no estuvo: cada afirmación lleva su uid, su flow_id o su línea de log, y lo que es inferencia se dice.</li>
</ul>

<h2>Para leer más</h2>
<p>NIST SP 800-61r3 (2025): §1 (definiciones), §2.1 (el ciclo de vida y su relación con el CSF 2.0, tabla 1), tabla 3 (Detect, Respond y Recover con sus recomendaciones) y el glosario (indicadores de compromiso, TTP). NIST SP 800-94, §2.1 y §2.2 (qué hace un IDPS ante un incidente). En la documentación de Security Onion, “Alerts” (reconocer y escalar) y “Cases”.</p>
`,
  tarea: {
    titulo: 'Triage de tres alertas',
    escenario: `<p>Sos el analista de turno en el SOC de una empresa chica. La red interna es <code>10.1.0.0/16</code>: los servidores en <code>10.1.10.0/24</code> y las PC en <code>10.1.20.0/24</code>. El inventario dice: <code>10.1.10.5</code> es el servidor de salto por SSH (bastión) de los administradores; <code>10.1.10.8</code>, el servidor web público; <code>10.1.0.53</code>, el DNS interno. Todas las PC tienen el antivirus corporativo, que consulta reputación por DNS a <code>rep.antivirus-ejemplo.net</code>. Todo en hora UTC.</p>
<p>Llegás a las 10:00 y hay tres alertas sin reconocer, con estos extractos de logs (estilo Zeek; los campos están recortados):</p>
<pre><span class="c">A1 08:02:11  "Posible túnel DNS: muchas consultas TXT con subdominios largos"  10.1.20.33 → 10.1.0.53</span>
dns.log  08:02:11  uid=CdT1  10.1.20.33 → 10.1.0.53  TXT  jjj.tbbtyr.pbz.j.02.rep.antivirus-ejemplo.net    NOERROR
dns.log  08:02:14  uid=CdT1  10.1.20.33 → 10.1.0.53  TXT  jjj.jvxvcrqvn.bet.j.02.rep.antivirus-ejemplo.net NOERROR
dns.log  08:02:19  uid=CdT1  10.1.20.33 → 10.1.0.53  TXT  arjf.lpbzovangbe.pbz.j.02.rep.antivirus-ejemplo.net NOERROR

<span class="c">A2 08:15:40  "Fuerza bruta de SSH"  203.0.113.50 → 10.1.10.5:22</span>
conn.log 08:15:02–08:19:31  214 conexiones 203.0.113.50 → 10.1.10.5:22, todas SF, 2,0–2,4 s, ~1,9 kB / ~2,3 kB
conn.log 08:19:58  uid=CsH9  203.0.113.50 → 10.1.10.5:22   SF  duration=1846  orig_bytes=51 230  resp_bytes=3 412 905
conn.log 08:24:10  uid=CxF2  10.1.10.5 → 198.51.100.77:443  SF  duration=212   orig_bytes=9 604 113  resp_bytes=48 210
conn.log 08:31:05–08:31:09  250 conexiones 10.1.10.5 → 10.1.20.1–250:445, S0 o REJ
ssl.log  08:24:10  uid=CxF2  version=TLSv13  server_name=files-sync-ejemplo.net

<span class="c">A3 09:40:03  "Intento de path traversal en la URI"  192.0.2.140 → 10.1.10.8:80</span>
conn.log 09:40:03  uid=CwP4  192.0.2.140 → 10.1.10.8:80  SF  orig_bytes=212  resp_bytes=287
http.log 09:40:03  uid=CwP4  GET /../../../../etc/passwd  status_code=404
conn.log            (ninguna otra conexión de 192.0.2.140 ni de 10.1.10.8 hacia afuera ese día)</pre>
<p>Tu jefa te pide un informe corto antes de las 11.</p>`,
    entregables: [
      'El veredicto de cada alerta (falso positivo, verdadero sin impacto o incidente para escalar) con la evidencia que lo apoya.',
      'Para el incidente: una línea de tiempo en UTC, con la fuente (log y uid) de cada evento.',
      'La magnitud: qué equipos, cuentas o datos pueden estar afectados y dónde más buscarías.',
      'Las primeras acciones de contención, en orden, y qué evidencia preservarías antes.',
      'Qué ajuste harías a la regla de A1 y qué no harías.',
    ],
    criterios: [
      'A1 es un falso positivo: los subdominios son nombres de sitios en ROT13 (jjj.tbbtyr.pbz es www.google.com) bajo el dominio del antivirus que figura en el inventario. Lo demuestro decodificando al menos uno.',
      'Para A1 propongo una excepción acotada (ese dominio, o esas PC hacia el DNS interno), no desactivar la regla de túnel DNS.',
      'A2 es un incidente: 214 conexiones cortas e iguales (intentos rechazados) seguidas de una sesión de casi 31 minutos con 3,4 MB del servidor hacia el atacante, que indica un ingreso exitoso.',
      'Veo lo que pasó después desde el propio bastión: una subida de unos 9,6 MB a una IP externa por TLS 1.3 (CxF2, posible exfiltración) y un barrido del puerto 445 sobre toda la red de PC (movimiento lateral).',
      'La línea de tiempo de A2 está en orden, en UTC y cada punto tiene su log y uid.',
      'La contención aísla el bastión de la red sin apagarlo, bloquea 203.0.113.50 y 198.51.100.77 (y el nombre files-sync-ejemplo.net), y deshabilita o cambia las credenciales usadas por SSH; antes guardo la evidencia (logs, captura si la hay, hash).',
      'Para la magnitud busco las IP y el dominio en los logs de toda la red, reviso si alguna PC contestó al barrido del 445 y qué cuentas iniciaron sesión en el bastión.',
      'A3 es un verdadero sin impacto: el ataque existió pero recibió 404 y una respuesta chica, sin más actividad del origen ni del servidor; lo documento y lo cierro (opcionalmente bloqueando el origen).',
    ],
    solucion: `<p><strong>A1: falso positivo.</strong> Los subdominios son ROT13: <code>jjj.tbbtyr.pbz</code> → www.google.com, <code>jjj.jvxvcrqvn.bet</code> → www.wikipedia.org, <code>arjf.lpbzovangbe.pbz</code> → news.ycombinator.com. Es el antivirus consultando la reputación de los sitios que visita la PC, por DNS y hacia el dominio del inventario (lo mismo que hace Sophos en la traza de Kurose de la lección de Zeek). La regla acertó con la forma (TXT, subdominios largos) pero no con la intención. Ajuste: una excepción para <code>rep.antivirus-ejemplo.net</code> consultado al DNS interno, documentada. No se desactiva la regla: un túnel DNS real hacia otro dominio tiene que seguir saltando.</p>
<p><strong>A2: incidente, se escala.</strong> Línea de tiempo (UTC):</p>
<pre>08:15:02–08:19:31  conn.log   214 conexiones SSH de 203.0.113.50 al bastión, ~2 s y ~2 kB cada una: intentos rechazados
08:15:40           Suricata   alerta de fuerza bruta (A2)
08:19:58           conn.log   CsH9: sesión SSH de 1846 s (hasta ~08:50:44), 3,4 MB del servidor al atacante: ingreso exitoso
08:24:10           conn.log   CxF2: el bastión sube 9,6 MB a 198.51.100.77:443 en 212 s
08:24:10           ssl.log    CxF2: TLS 1.3, SNI files-sync-ejemplo.net
08:31:05–08:31:09  conn.log   el bastión barre 10.1.20.1–250 en el puerto 445 (S0/REJ): reconocimiento para moverse a las PC</pre>
<p>Lo que es evidencia: los intentos, la sesión larga, la subida y el barrido, con sus uid. Lo que es inferencia: que la subida sean datos robados (está cifrada; el tamaño, el destino desconocido y el momento lo hacen probable) y qué cuenta se usó (hay que mirar los logs de autenticación del bastión).</p>
<p><strong>Magnitud.</strong> El bastión tiene acceso administrativo a otros servidores: hay que revisar desde él todas las conexiones salientes de la mañana, no solo el 445. Buscar 203.0.113.50, 198.51.100.77 y files-sync-ejemplo.net en los logs de toda la red; ver si alguna PC respondió al barrido (todas S0/REJ en el extracto, pero hay que confirmarlo en el conn.log completo); revisar qué usuarios iniciaron sesión en el bastión y si esas credenciales se usan en otros lados.</p>
<p><strong>Contención, en orden.</strong> Guardar antes los logs del período, la captura completa si el sensor la tiene, y si es posible la memoria del bastión; calcular hashes. Después: aislar el bastión de la red (por el switch o el firewall, sin apagarlo); bloquear 203.0.113.50 y 198.51.100.77 y el nombre en el DNS; deshabilitar las cuentas que iniciaron sesión y cambiar sus contraseñas; avisar a los administradores (el bastión es de ellos) y a quien deba saberlo según el plan. La erradicación y la recuperación vienen después del análisis: no se reinstala el bastión hasta saber cómo entraron (una contraseña débil, por los intentos) y qué dejaron.</p>
<p><strong>A3: verdadero sin impacto.</strong> Hubo un intento de path traversal, pero el servidor contestó 404 con 287 bytes (una página de error) y no hay más actividad del origen ni salidas del servidor web. Se documenta, se puede bloquear 192.0.2.140 y se cierra. Si el servidor hubiera contestado 200 con un archivo de varios kB, sería otra historia.</p>`,
  },
  quiz: [
    { q: 'Una alerta de Suricata, ¿es un incidente?', o: ['Siempre', 'No: es un evento que se analiza; se declara incidente cuando cumple los criterios definidos', 'Solo si es de severidad 1', 'Nunca'], a: 1,
      e: 'NIST SP 800-61r3, DE.AE-08.' },
    { q: 'En la revisión 3 de NIST SP 800-61, ¿qué funciones del CSF 2.0 son la respuesta al incidente propiamente dicha?', o: ['Gobernar, Identificar y Proteger', 'Detectar, Responder y Recuperar', 'Solo Responder', 'Proteger y Recuperar'], a: 1,
      e: 'Gobernar, Identificar y Proteger son la preparación; la mejora (ID.IM) atraviesa todo.' },
    { q: '¿Qué diferencia hay entre escalar y elevar?', o: ['Ninguna', 'Escalar es sumar recursos o tiempo; elevar es involucrar a un nivel más alto de la dirección', 'Elevar es cerrar', 'Escalar es avisar a la policía'], a: 1,
      e: 'RS.MA-04.' },
    { q: 'Encontrás un servidor comprometido. ¿Qué hacés primero?', o: ['Lo apagás', 'Lo reinstalás', 'Guardás la evidencia y lo aislás de la red sin apagarlo', 'Nada hasta el informe'], a: 2,
      e: 'Apagar borra la memoria; reinstalar, el disco. Contener no es destruir.' },
    { q: '¿Qué es estimar la magnitud de un incidente?', o: ['Contar las alertas', 'Buscar indicadores de compromiso también en equipos que no se sabe si fueron afectados', 'Calcular el costo', 'Medir el ancho de banda'], a: 1,
      e: 'RS.AN-08: subestimarla deja al atacante trabajando en otro lado.' },
    { q: 'Antes de restaurar desde un respaldo, NIST recomienda…', o: ['Nada', 'Verificar su integridad y buscar indicadores de compromiso', 'Borrarlo', 'Restaurar todo junto'], a: 1,
      e: 'RC.RP-03: el respaldo puede estar comprometido.' },
    { q: 'En la tarea, ¿qué convierte la fuerza bruta de A2 en un incidente?', o: ['La cantidad de intentos', 'La sesión de 31 minutos con 3,4 MB, seguida de una subida grande y un barrido interno desde el bastión', 'Que sea SSH', 'La hora'], a: 1,
      e: 'Los intentos solos serían un verdadero sin impacto.' },
  ],
  sources: [
    { title: 'NIST SP 800-61r3, Incident Response Recommendations and Considerations for Cybersecurity Risk Management', ref: '50-seguridad/nist/nist-sp800-61r3-incidentes.md', url: 'https://csrc.nist.gov/pubs/sp/800/61/r3/final',
      points: ['§1: evento, evento adverso e incidente. §2.1: el ciclo de vida anterior y el nuevo con las funciones del CSF 2.0 (figura 2 y tabla 1).', 'Tabla 3: DE.CM, DE.AE, RS.MA, RS.AN, RS.CO, RS.MI y RC.RP. Glosario: IOC y TTP. Dominio público.'] },
    { title: 'NIST SP 800-94, Guide to Intrusion Detection and Prevention Systems', ref: '50-seguridad/nist/nist-sp800-94-idps.md', url: 'https://csrc.nist.gov/pubs/sp/800/94/final',
      points: ['§2.1 y §2.2: el IDPS ante un incidente (avisar, registrar, prevenir).'] },
    { title: 'Documentación de Security Onion', ref: '50-seguridad/security-onion/securityonion-docs.md', url: 'https://docs.securityonion.net/',
      points: ['Alerts (reconocer y escalar) y Cases (analistas, comentarios, observables). CC BY 4.0: resumida.'] },
    { title: 'Documentación de Zeek: conn.log', ref: '50-seguridad/zeek/md/logs_conn.md', url: 'https://docs.zeek.org/en/master/logs/conn.html',
      points: ['Conversión de ts con date. CC BY 4.0.'] },
  ],
};
