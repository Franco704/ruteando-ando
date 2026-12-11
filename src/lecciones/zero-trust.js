// Unidad 11, lección 5 (cierra la unidad y lleva la tarea). NIST SP 800-207 resumida: §2 (definición, zona de confianza
// implícita, PDP/PEP), §2.1 (siete principios), §2.2 (supuestos de red), §3 (PE, PA, PEP, fuentes de datos, planos de
// control y de datos), §3.1 (identidad, microsegmentación, perímetro definido por software), §3.4.1 (requisitos de red),
// §5 (amenazas) y §7 (migración). Lab: zero-trust-fundamentals de containerlab-free-labs (MIT; pasos propios, leídos del
// código: JWT HS256 de 5 min, validación contra la sesión en MongoDB en cada pedido, revocación al salir, audit_logs).
// Tarea propia que junta la unidad.
export const zeroTrust = {
  id: 'zero-trust',
  unidad: 11,
  title: 'Zero Trust (NIST SP 800-207)',
  keywords: 'zero trust confianza cero ztna nist 800-207 perimetro movimiento lateral zona de confianza implicita pdp pep policy engine policy administrator policy enforcement point minimo privilegio por sesion politica dinamica postura del dispositivo cdm mfa microsegmentacion software defined perimeter sdp plano de control plano de datos jwt token revocacion identidad',
  tldr: 'Zero Trust parte de suponer que la red ya está comprometida: estar “adentro” no da confianza. Cada acceso a cada recurso se decide por separado, según quién pide, desde qué equipo, en qué estado y para qué, con el mínimo privilegio y revisando todo el tiempo. Lo decide un motor de políticas y lo hace cumplir un punto de control pegado al recurso. No es un producto: es un plan que se aplica de a un proceso por vez.',
  goals: [
    'Explicar qué problema del modelo de perímetro ataca Zero Trust.',
    'Enumerar los principios de NIST SP 800-207 y reconocerlos en un diseño.',
    'Ubicar el motor de políticas, el administrador y el punto de control en una arquitectura.',
    'Probar en un lab la verificación en cada pedido y la revocación de una sesión.',
  ],
  body: `
<h2>El problema</h2>
<p>El diseño clásico es un castillo: un firewall fuerte en el borde y, adentro, confianza. NIST SP 800-207 señala lo que falla: una vez que alguien está en la red interna (un empleado, un equipo infectado, un atacante con una clave robada), tiene acceso amplio y se mueve de lado sin que nadie lo frene. Además, el “adentro” ya no existe: hay gente trabajando desde su casa, servicios en la nube y equipos que no son de la empresa. El firewall del borde no ve nada de eso.</p>

<h2>Cómo funciona</h2>
<h3>La idea</h3>
<p>NIST define Zero Trust como un conjunto de ideas para decidir cada acceso con el <strong>mínimo privilegio</strong> y <strong>por pedido</strong>, tratando a la red <strong>como si estuviera comprometida</strong>. La pregunta deja de ser “¿está adentro?” y pasa a ser: ¿quién es, con cuánta certeza?, ¿desde qué equipo y en qué estado está?, ¿necesita este recurso para esta tarea?, ¿algo del contexto (hora, lugar, comportamiento) cambia la respuesta?</p>
<p>NIST lo explica con un aeropuerto: todos pasan por el control de seguridad y después circulan libres por la zona de embarque. Esa zona es una <strong>zona de confianza implícita</strong>: todo lo que está adentro vale lo que valía en el último control. Zero Trust no elimina los controles: los acerca al recurso, para que esa zona sea lo más chica posible.</p>

<h3>Los siete principios</h3>
<ol>
  <li><strong>Todo es un recurso</strong>: servidores, servicios en la nube, sensores, impresoras, y también los equipos personales que acceden a algo de la empresa.</li>
  <li><strong>Toda comunicación se protege, venga de donde venga.</strong> Estar en la red de la empresa no da confianza: todo con confidencialidad, integridad y autenticación del origen.</li>
  <li><strong>El acceso se da por sesión</strong>, a un recurso, con el mínimo privilegio. Entrar a uno no abre la puerta de otro.</li>
  <li><strong>La política es dinámica</strong>: identidad, aplicación, estado del equipo y otros atributos de comportamiento y del entorno.</li>
  <li><strong>Se mide la integridad y la postura de todos los equipos</strong>: parches, vulnerabilidades, si son administrados o no.</li>
  <li><strong>Autenticación y autorización dinámicas y estrictas antes de cada acceso</strong>, con MFA, y reevaluadas durante la sesión.</li>
  <li><strong>Se junta toda la información posible</strong> (equipos, tráfico, pedidos) para mejorar las políticas.</li>
</ol>

<h3>Las piezas</h3>
<pre>                 plano de control
     ┌──────────── PE (decide) ◄── políticas, identidad, postura del equipo,
     │             PA (ejecuta)      inteligencia de amenazas, registros, SIEM, PKI
     │                │
 sujeto ─────────►  PEP  ─────────► recurso
 (usuario+equipo)     plano de datos</pre>
<ul>
  <li><strong>PE</strong> (<em>Policy Engine</em>): decide si se da, se niega o se revoca el acceso, con un algoritmo que combina la política con datos de afuera. Registra cada decisión.</li>
  <li><strong>PA</strong> (<em>Policy Administrator</em>): ejecuta la decisión: abre o cierra el camino, entrega la credencial de la sesión. PE y PA juntos son el <strong>PDP</strong>.</li>
  <li><strong>PEP</strong> (<em>Policy Enforcement Point</em>): el que deja pasar o corta. Puede ser un agente en la notebook, un gateway delante del recurso o un portal.</li>
</ul>
<p>NIST pide separar el <strong>plano de control</strong> (donde PE, PA y PEP hablan) del <strong>plano de datos</strong> (donde viaja el trabajo), y que ningún recurso sea alcanzable sin pasar por un PEP: un servidor detrás de un PEP ni siquiera debería responder a un escaneo. También advierte algo que en esta guía vimos varias veces: la identidad de un equipo no puede ser algo falsificable, como una MAC.</p>

<h3>Tres caminos para construirlo</h3>
<div class="table-wrap"><table>
  <tr><th>Enfoque</th><th>Qué manda</th><th>En la red</th></tr>
  <tr><td>Gobierno de identidad</td><td>Quién es y qué atributos tiene</td><td>Todos tienen conectividad básica; los recursos se cierran por identidad. Sirve para SaaS. Sigue habiendo que vigilar reconocimiento y ataques en la red.</td></tr>
  <tr><td>Microsegmentación</td><td>Gateways (switches, routers, firewalls) delante de cada recurso o grupo chico</td><td>Lo más parecido a lo que vimos: VLAN, ACL, VRF, firewalls, pero administrados y reconfigurables al vuelo. Con firewalls sin estado y cambios a mano, NIST lo considera una mala opción.</td></tr>
  <tr><td>Perímetro definido por software (SDP)</td><td>El PA como controlador de red que arma y desarma caminos</td><td>Overlays, SDN; un agente y un gateway arman un canal seguro por cada acceso.</td></tr>
</table></div>
<p>La guía de campus de Cisco muestra la versión de red: 802.1X en el acceso para saber quién es cada equipo, y segmentación por grupos sobre un overlay (SD-Access). Y NIST lo dice: una solución completa usa algo de los tres.</p>

<h3>Cómo se empieza</h3>
<p>NIST insiste en que no es un reemplazo de golpe sino un camino (§7): casi todas las organizaciones van a vivir mucho tiempo con una mezcla de perímetro y Zero Trust. Lo primero es el inventario: equipos, usuarios, flujos y procesos. Sin eso, el PE niega pedidos legítimos por falta de información, sobre todo si hay sistemas que nadie declaró. Después se elige <strong>un proceso de negocio</strong>, de los de más valor, y se lo migra.</p>

<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El PE/PA es la joya.</strong> Quien controla las reglas del motor de políticas abre lo que quiera; quien lo tira abajo deja a todos afuera (NIST §5.1 y §5.2). Se protege, se replica y se audita cada cambio de política.</li>
  <li><strong>Credenciales robadas.</strong> Zero Trust no las evita, pero limita el daño: la cuenta comprometida solo llega a lo suyo, y un algoritmo que mira el contexto puede notar un patrón raro (§5.3). MFA reduce el riesgo; no lo elimina.</li>
  <li><strong>Menos visibilidad en el paquete, más en el registro.</strong> Si todo va cifrado, el sensor de red ve poco (§5.4): quedan los metadatos (quién con quién, cuándo, cuánto) y, sobre todo, el registro de cada decisión del PE. Esos registros también son un blanco: muestran qué cuentas valen más (§5.5).</li>
  <li><strong>Las cuentas de servicio también.</strong> Los procesos automáticos y los agentes que administran la arquitectura tienen credenciales y privilegios como cualquiera (§5.7).</li>
</ul>

<h2>Para leer más</h2>
<ul>
  <li>NIST SP 800-207, <em>Zero Trust Architecture</em>: §2 a §3.4, §5 y §7.</li>
  <li>La tarea de abajo junta toda la unidad: campus, Wi-Fi, QoS, alta disponibilidad y un primer paso de Zero Trust.</li>
</ul>
`,
  lab: {
    titulo: 'Verificar en cada pedido: un servicio de identidad y una API protegida',
    herramienta: 'Docker Compose',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Levantás la prueba de concepto <strong>zero-trust-fundamentals</strong> de <code>containerlab-free-labs</code> (licencia MIT; enlace en Fuentes): un servicio de <strong>identidad</strong> que entrega tokens de 5 minutos, una <strong>API web</strong> que consulta a ese servicio en cada pedido, y una base MongoDB con las sesiones y un registro de auditoría. Ubicás cada pieza en el modelo de NIST, probás la revocación y buscás lo que le falta para cumplir los principios.</p>
<p>Necesitás Docker con Compose y <code>curl</code>. <code>sudo</code> hace falta si tu usuario no está en el grupo <code>docker</code>, y para <code>tcpdump</code>. A pesar del nombre del repositorio, este lab no usa containerlab.</p>`,
    topologia: `  vos (curl) ──► web :8080  (API, /api/profile protegido)
       │              │  POST /auth/validate en cada pedido
       └────────► identity :8443  (login, tokens, sesiones)
                      │
                   MongoDB  (users, sessions, audit_logs; sin puerto publicado)`,
    pasos: [
      { titulo: 'Levantar el lab', html: `<pre>git clone https://github.com/ciscoittech/containerlab-free-labs
cd containerlab-free-labs/zero-trust-fundamentals
docker compose up -d --build           <span class="c">o docker-compose, según tu versión</span>
curl -s localhost:8443/health; curl -s localhost:8080/health</pre>
<p>Mirá <code>docker-compose.yml</code>: ¿qué servicios publican un puerto en tu máquina y cuál no?</p>` },
      { titulo: 'Sin token y con token', html: `<pre>curl -s localhost:8080/
curl -si localhost:8080/api/profile | head -1
TOKEN=$(curl -s -X POST localhost:8443/auth/login -H 'Content-Type: application/json' \\
  -d '{"username":"alice","password":"password123","device_id":"notebook-1"}' | python3 -c 'import sys,json; print(json.load(sys.stdin)["access_token"])')
curl -s localhost:8080/api/profile -H "Authorization: Bearer $TOKEN"</pre>
<p>En el modelo de NIST, ¿cuál de los dos servicios es el PEP y cuál hace de PE/PA?</p>` },
      { titulo: 'Qué lleva el token', html: `<pre>python3 -c 'import sys,base64; p=sys.argv[1].split(".")[1]; print(base64.urlsafe_b64decode(p+"="*(-len(p)%4)).decode())' "$TOKEN"</pre>
<p>¿Qué datos viajan adentro? ¿Están cifrados? ¿Cuánto dura (<code>exp</code> menos <code>iat</code>)?</p>` },
      { titulo: 'Revocar antes de que venza', html: `<pre>curl -s -X POST localhost:8443/auth/logout -H "Authorization: Bearer $TOKEN"
curl -s localhost:8080/api/profile -H "Authorization: Bearer $TOKEN"
curl -s -X POST localhost:8443/auth/validate -H 'Content-Type: application/json' -d "{\\"token\\":\\"$TOKEN\\"}"</pre>
<p>El token todavía no venció y su firma es válida. ¿Por qué lo rechazan? ¿Qué pasaría si la API solo verificara la firma, sin preguntarle al servicio de identidad?</p>` },
      { titulo: 'El registro de auditoría', html: `<pre>curl -s -X POST localhost:8443/auth/login -H 'Content-Type: application/json' -d '{"username":"alice","password":"mal"}'
curl -s localhost:8443/metrics
docker exec zt-mongodb mongosh zero_trust --quiet --eval 'db.audit_logs.find({},{_id:0}).sort({timestamp:-1}).limit(6)'</pre>
<p>¿Qué eventos quedaron? ¿Qué le serviría a un analista y qué le falta (por ejemplo, la dirección de origen)?</p>` },
      { titulo: 'Mirar el cable y criticar', html: `<pre>sudo tcpdump -i any -l -A -s0 'tcp port 8443' | grep --line-buffered -E 'password|access_token'
<span class="c"># en otra terminal, repetí el login del paso 2</span></pre>
<p>Con lo que viste, compará el lab con los principios de NIST: ¿se protege toda comunicación? ¿Se evalúa el estado del equipo (mirá qué hace el servicio con <code>device_id</code>)? ¿Quién puede consultar <code>/metrics</code>? Al terminar: <code>docker compose down -v</code>.</p>` },
    ],
    verificacion: `<pre>GET /api/profile sin token          <span class="c">401</span>
GET /api/profile con token          <span class="c">200, “Access granted”, alice con rol user</span>
después de /auth/logout             <span class="c">401: Invalid or expired token (la API) / Session not found or revoked (identidad)</span>
audit_logs                          <span class="c">login_success, token_validation_success, logout, token_validation_failed, login_failed</span></pre>`,
    solucion: `<p><strong>Paso 1.</strong> Identidad (8443) y web (8080) publican puertos; MongoDB no, solo la ven los otros dos por la red interna de Compose. Bien: la base no es alcanzable desde afuera.</p>
<p><strong>Paso 2.</strong> La API web es el <strong>PEP</strong>: deja pasar o corta, pero no decide. El servicio de identidad hace de <strong>PE y PA</strong>: autentica, emite la credencial de la sesión y, en cada pedido, responde si sigue valiendo. Es el principio 6: verificación antes de cada acceso, no solo al entrar.</p>
<p><strong>Paso 3.</strong> El token es un JWT: tres partes en base64; la del medio trae <code>sub</code>, <code>username</code>, <code>role</code>, <code>iat</code> y <code>exp</code>, separados por 300 segundos. <strong>No está cifrado</strong>, solo firmado (HS256): cualquiera que lo vea lo lee. La firma impide modificarlo sin la clave.</p>
<p><strong>Paso 4.</strong> El servicio de identidad no solo verifica la firma y la fecha: busca el hash del token entre las sesiones activas de MongoDB, y al salir la sesión quedó inactiva. Por eso un token válido deja de servir apenas se revoca, y por eso tampoco alcanzaría con conocer la clave de firma (que está en <code>docker-compose.yml</code>) para fabricar un token de bob: no tendría sesión. Si la API solo verificara la firma, el token seguiría sirviendo hasta que venza.</p>
<p><strong>Paso 5.</strong> Quedan el login fallido, los éxitos, cada validación y el logout, con usuario y hora. Falta lo que un analista pide primero: dirección de origen, equipo real y recurso pedido. <code>/metrics</code> responde sin autenticación.</p>
<p><strong>Paso 6.</strong> El servicio de identidad habla <strong>HTTP sin TLS</strong> aunque use el puerto 8443: la contraseña y el token cruzan en texto claro (viola el principio 2). <code>device_id</code> lo declara el cliente y solo se guarda: no hay evaluación de la postura del equipo (principio 5). Las contraseñas se guardan con SHA-256 sin sal y la clave de firma está en el archivo de Compose. Es una prueba de concepto: muestra la verificación continua y la revocación, que es la parte más difícil de ver en un dibujo.</p>`,
  },
  quiz: [
    { q: '¿Qué supone Zero Trust sobre la red interna?', o: ['Que es segura', 'Que puede estar comprometida: estar adentro no da confianza', 'Que no existe', 'Que solo hay que cuidar el borde'], a: 1,
      e: 'NIST SP 800-207 §2 y §2.2.' },
    { q: 'En el modelo de NIST, ¿quién decide si se da un acceso?', o: ['El PEP', 'El Policy Engine (con el Policy Administrator, que ejecuta la decisión)', 'El recurso', 'El usuario'], a: 1,
      e: 'El PEP hace cumplir lo que el PDP decide.' },
    { q: '¿Qué es una zona de confianza implícita?', o: ['Una VPN', 'La zona detrás del último punto de control, donde todo vale lo mismo; Zero Trust busca achicarla', 'La DMZ', 'Una VLAN de invitados'], a: 1,
      e: 'El ejemplo del aeropuerto: la zona de embarque.' },
    { q: 'Una persona ya entró a la aplicación de sueldos. ¿Puede entrar a la de compras sin otra evaluación?', o: ['Sí, ya está autenticada', 'No: el acceso se da por sesión y por recurso', 'Sí, si está en la red interna', 'Solo si es administradora'], a: 1,
      e: 'Principio 3.' },
    { q: '¿Por qué NIST dice que la identidad de un equipo no puede ser su MAC?', o: ['Porque es muy larga', 'Porque se puede falsificar: hace falta una credencial emitida por la empresa', 'Porque cambia con DHCP', 'Porque IPv6 no la usa'], a: 1,
      e: '§3.4.1, requisito 2.' },
    { q: 'En el lab, después del logout, un token que no venció es rechazado. ¿Por qué?', o: ['Porque cambió la firma', 'Porque el servicio de identidad busca la sesión en cada pedido y la sesión quedó revocada', 'Porque la API lo borró', 'Porque se reinició MongoDB'], a: 1,
      e: 'Verificación continua: si la API solo mirara la firma, seguiría valiendo.' },
    { q: '¿Cuál es el riesgo propio de una arquitectura Zero Trust según NIST?', o: ['Ninguno', 'El motor de políticas se vuelve un punto del que depende todo: si se cae o lo controlan, afecta a todos', 'Que no admite cifrado', 'Que obliga a usar IPv6'], a: 1,
      e: '§5.1 y §5.2: se protege y se replica.' },
    { q: '¿Cómo recomienda NIST empezar?', o: ['Apagando el firewall', 'Con un inventario de equipos, usuarios y flujos, y migrando un proceso de negocio por vez', 'Comprando un producto Zero Trust', 'Cambiando todas las direcciones IP'], a: 1,
      e: '§7: la mayoría vive mucho tiempo con un modelo híbrido.' },
  ],
  tarea: {
    titulo: 'Un campus de tres edificios con voz que no se corta',
    escenario: `<p>Una clínica regional renueva su red. Tiene tres edificios a menos de 500 m, unidos por fibra monomodo que llega al edificio A:</p>
<div class="table-wrap"><table>
  <tr><th>Edificio</th><th>Pisos</th><th>Por piso</th><th>Además</th></tr>
  <tr><td>A, administración e internación</td><td>4</td><td>96 puestos a 1 Gbps (PC y teléfono IP) y 6 AP Wi-Fi 6 a 5 Gbps</td><td>La sala de servidores (historias clínicas, telefonía) y la salida WAN</td></tr>
  <tr><td>B, consultorios</td><td>2</td><td>Lo mismo que en A</td><td>—</td></tr>
  <tr><td>C, laboratorio</td><td>2</td><td>Lo mismo que en A</td><td>Equipos de análisis que no admiten usuario ni certificado</td></tr>
</table></div>
<p>En cada piso hay un armario con un stack de tres switches de 48 puertos; cada stack puede subir con módulos de 2 × 25 Gbps en los switches que elijas. La clínica tiene una central telefónica en la sala de servidores y hasta <strong>20 llamadas simultáneas</strong> hacia afuera por un troncal SIP. Para salir hay un enlace de 100 Mbit/s con un proveedor y se puede contratar un segundo de 30 Mbit/s con otro. El año pasado un equipo infectado del laboratorio llegó por la red al servidor de historias clínicas, y el directorio pide que “no vuelva a pasar”.</p>`,
    entregables: [
      'El diagrama de capas: dos o tres, dónde está el núcleo (si lo hay) y cuántos enlaces entre edificios necesitás, con la cuenta.',
      'Los uplinks de un stack de piso: en qué switches van, la sobresuscripción normal y la que queda si se cae un switch con uplink.',
      'Dónde termina la capa 2 y cómo es la redundancia de la distribución (y si necesitás FHRP).',
      'Las redes inalámbricas: cuántos SSID, con qué seguridad cada uno y qué modelo de controladora.',
      'La política de QoS: clases con su DSCP, dónde se marca, en qué puertos se encola y cuánto reservás para voz en el WAN.',
      'La alta disponibilidad: equipos en par, controladora, salida WAN y cómo detectás que un enlace murió.',
      'Un primer paso de Zero Trust para que un equipo del laboratorio no llegue a las historias clínicas.',
    ],
    criterios: [
      'Tres distribuciones (una por edificio). Justifico núcleo dedicado o núcleo colapsado en A con la cuenta: malla de 3 enlaces, núcleo con 6, o estrella hacia A con 2 (4 con redundancia). Elegir A como núcleo colapsado es razonable porque ahí llega la fibra y están los servidores.',
      'Uplinks en dos miembros que no son el activo del stack. Normal: (96 × 1 + 6 × 5) / (2 × 25) = 126 / 50 = 2,52:1. Si se cae un switch con uplink (y con él 32 puestos y 2 AP): 84 / 25 = 3,36:1. Reparto AP y puestos entre los tres switches.',
      'Distribución simplificada: un par StackWise Virtual por edificio, acceso con EtherChannel (MEC) a los dos, capa 3 desde la distribución; sin STP bloqueando ni FHRP. Cada VLAN en un solo edificio.',
      'SSID de personal con WPA2/WPA3-Enterprise y 802.1X contra RADIUS redundante; SSID de equipos sin usuario con PSK larga y su propia VLAN; invitados con red aparte que termina fuera del firewall. Controladora centralizada (hay distribución y sala de servidores) en par HA SSO; 5 GHz preferido.',
      'Voz EF (46) con cola de prioridad limitada; señalización SIP en su clase (CS3 o AF31, con la marca explicada); ruteo CS6; datos clínicos AF21; resto default. Marco en el switch de acceso (frontera de confianza: no creo la marca de las PC) y encolo en los uplinks y en la salida WAN. Reserva de voz: 20 × ~90 kbit/s ≈ 1,8 Mbit/s, redondeado a 2 Mbit/s; entra también en el enlace de respaldo.',
      'Pares SSO/NSF en la distribución, controladoras en HA SSO, dos routers WAN con dos proveedores y FHRP con seguimiento (o un solo par de distribución que rutea a los dos), BFD para detectar la caída en menos de un segundo. Nombro qué pasa si se cae el edificio A.',
      'Zero Trust: el recurso a proteger es el servidor de historias clínicas. Pongo un PEP delante (firewall o gateway) que solo deja pasar sesiones autenticadas desde equipos administrados y del personal autorizado; los equipos del laboratorio van a su propio segmento sin camino al servidor. Inventario primero, y registro de cada decisión hacia el SOC.',
    ],
    solucion: `<p><strong>1. Capas.</strong> Hay tres bloques de distribución (A, B y C). Sin núcleo dedicado, unir los tres en malla son 3 × 2 / 2 = 3 enlaces; con núcleo, 3 × 2 = 6 más los equipos de núcleo. Con tres edificios la guía de Cisco recién empieza a recomendar un núcleo, y la fibra ya llega a A: la opción más simple es un <strong>núcleo colapsado en A</strong>, con B y C conectados en estrella al par de distribución de A (dos enlaces por edificio, uno a cada switch del par: 4 en total). Si la clínica planea un cuarto edificio, conviene dejar previsto el núcleo dedicado.</p>
<p><strong>2. Uplinks.</strong> Cada stack tiene tres switches; el activo y el de respaldo no deberían tener uplinks, pero con tres switches uno de los dos tiene que tenerlos: pongo los módulos de 25 Gbps en los switches 2 y 3 y dejo el 1 como activo sin uplinks. Repartidos: 32 puestos y 2 AP por switch. Normal: 96 × 1 + 6 × 5 = 126 Gbps contra 2 × 25 = 50 Gbps, <strong>2,52:1</strong>. Si se cae el switch 3: quedan 64 puestos y 4 AP, 84 Gbps contra 25 Gbps, <strong>3,36:1</strong>. Muy por debajo de los 20:1 que la guía ve en redes reales. Desde la distribución de B o C hacia A: 2 pisos × 50 Gbps = 100 Gbps contra 2 × 40 o 2 × 100 Gbps según la óptica; con 2 × 40, 1,25:1.</p>
<p><strong>3. Capa 2.</strong> Distribución simplificada: en cada edificio dos switches en StackWise Virtual; cada stack de piso sube con un EtherChannel de dos enlaces, uno a cada switch del par (MEC). La capa 2 termina en la distribución (gateways de las VLAN de ese edificio); hacia A, enlaces de capa 3. No hay enlaces bloqueados ni hace falta FHRP: el gateway es una sola interfaz lógica. Cada VLAN vive en un solo edificio.</p>
<p><strong>4. Wi-Fi.</strong> 8 pisos × 6 = 48 AP: controladora <strong>centralizada</strong> en la sala de servidores (hay distribución y centro de datos), en par HA SSO. Tres SSID: <em>Personal</em> con WPA2/WPA3-Enterprise y 802.1X contra dos RADIUS conectados al directorio (EAP-TLS para equipos de la clínica, PEAP si no hay certificados); <em>Equipos</em> con WPA2/WPA3-Personal, PSK larga, VLAN propia y acceso solo a lo que esos equipos necesitan; <em>Invitados</em> abierto con OWE o portal, que termina fuera del firewall con salida solo a Internet. Band Select para empujar a 5 GHz y PMF donde los clientes lo soporten.</p>
<p><strong>5. QoS.</strong></p>
<div class="table-wrap"><table>
  <tr><th>Clase</th><th>DSCP</th><th>Tratamiento</th></tr>
  <tr><td>Voz (RTP)</td><td>EF (46)</td><td>Cola de prioridad con límite</td></tr>
  <tr><td>Señalización (SIP)</td><td>CS3 (24) o AF31 (26)</td><td>Ancho de banda reservado chico</td></tr>
  <tr><td>Ruteo y control</td><td>CS6 (48)</td><td>Ancho de banda reservado</td></tr>
  <tr><td>Historias clínicas y sistemas</td><td>AF21 (18)</td><td>Ancho de banda reservado, WRED</td></tr>
  <tr><td>Resto</td><td>Default (0)</td><td>Lo que queda</td></tr>
</table></div>
<p>La asignación de clases sigue la convención de RFC 4594 (no está en la carpeta); lo que importa es usarla igual en toda la red. Se marca en el switch de acceso: el puerto del teléfono se clasifica por su VLAN de voz, y lo que venga marcado desde una PC se reescribe a 0 (frontera de confianza, RFC 2474 §7.1). Se encola en los uplinks de los stacks, en los enlaces entre edificios y en la salida WAN. Para la voz en el WAN: 20 llamadas × unos 90 kbit/s (G.711 con cabeceras, como en la captura) ≈ 1,8 Mbit/s; reservo 2 Mbit/s de prioridad, que entran tanto en el enlace de 100 como en el de 30 Mbit/s.</p>
<p><strong>6. Alta disponibilidad.</strong> Pares StackWise Virtual con SSO/NSF en las tres distribuciones; stacks con activo y respaldo; controladoras en HA SSO; dos RADIUS. Salida WAN: contratar el segundo proveedor y poner dos routers, cada uno con su enlace, colgados del par de distribución de A; la distribución rutea hacia los dos (o, si los routers hacen de gateway de una red de tránsito, FHRP con seguimiento del enlace). BFD entre los routers y los del proveedor, o hacia la distribución, para detectar en menos de un segundo un enlace que quedó “arriba” sin pasar tráfico. Punto débil que queda: el edificio A concentra núcleo, servidores y salida; si se pierde (incendio, corte de energía), se cae todo. Lo anoto como riesgo y, a futuro, una segunda sala en B.</p>
<p><strong>7. Zero Trust, primer paso.</strong> Lo que se quiere proteger es el servidor de historias clínicas. Primero el inventario: quién accede, desde qué equipos y con qué aplicación. Después, un PEP delante del servidor (un firewall con estado o un gateway de aplicación en la sala de servidores) que solo deje pasar sesiones de usuarios autenticados contra el directorio, con MFA para el acceso remoto, desde equipos administrados por la clínica (802.1X con certificado), y que registre cada decisión hacia el SIEM. Los equipos del laboratorio quedan en su propio segmento (VLAN y VRF o ACL) sin ningún camino al servidor: si necesitan mandar resultados, lo hacen hacia un único servicio intermedio. Con eso, el equipo infectado del año pasado no habría tenido ruta, y si una cuenta se roba, solo llega a lo que esa cuenta usa.</p>`,
  },
  sources: [
    { title: 'NIST SP 800-207, Zero Trust Architecture (2020)', ref: '50-seguridad/nist/nist-sp800-207-zero-trust.md', url: 'https://csrc.nist.gov/pubs/sp/800/207/final',
      points: ['§2: definición, movimiento lateral, zona de confianza implícita y el ejemplo del aeropuerto, PDP/PEP. §2.1: los siete principios. §2.2: supuestos de red.', '§3: PE, PA, PEP, fuentes de datos, plano de control y de datos. §3.1: identidad, microsegmentación, SDP. §3.4.1: requisitos de red (MAC no sirve como identidad, recursos detrás del PEP).', '§5: amenazas (subversión del PE/PA, DoS, credenciales robadas, visibilidad, registros, cuentas no personales). §7: migración híbrida, inventario, un proceso por vez. Dominio público.'] },
    { title: 'containerlab-free-labs, zero-trust-fundamentals', ref: '70-labs/containerlab-free-labs/zero-trust-fundamentals/', url: 'https://github.com/ciscoittech/containerlab-free-labs',
      points: ['docker-compose.yml y el código de services/identity y services/web: JWT HS256 de 5 minutos, /auth/validate contra la sesión en MongoDB, /auth/logout revoca, audit_logs, /metrics. Licencia MIT; los pasos del lab son propios.'] },
    { title: 'Cisco, Campus LAN and Wireless LAN Design Guide (2020)', ref: '60-semisenior/diseno/cisco-campus-lan-wlan-design-guide.md', url: 'https://www.cisco.com/c/en/us/td/docs/solutions/CVD/Campus/cisco-campus-lan-wlan-design-guide.html',
      points: ['Para la tarea: 802.1X en el acceso, SD-Access y segmentación por grupos, y lo resumido en las lecciones anteriores de la unidad. Solo resumido (© Cisco).'] },
  ],
};
