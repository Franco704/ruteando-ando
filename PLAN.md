# PLAN de Ruteando Ando

Estado del proyecto para retomar en cualquier sesión. Marcá `[x]` al terminar cada ítem.

## Cómo retomar
1. Leer `../ruteando-ando-fuentes/CLAUDE.md` y `../ruteando-ando-fuentes/INDICE.md` (licencias, rutas, labs de Jeremy por unidad).
2. Leer este archivo y buscar la primera fase sin terminar.
3. Tomar `src/lecciones/arp.js` como modelo de lección.
4. Antes de cerrar una fase: `npm test`, revisar en Firefox headless (escritorio y 390 px de ancho), actualizar este archivo y pedir OK antes de hacer commit.

## Reglas que no se negocian
- Palabras propias siempre. Solo CNP3 y Systems Approach se adaptan textualmente, con atribución. Fuentes al pie de cada lección.
- Capturas de terceros: se enlazan, no se suben al repo. Las capturas propias de los desafíos las genera el autor (ver TODO de la fase 14).
- Jeremy's IT Lab: solo recomendar el curso con enlace y el día o número de lab (campo `jeremy` del lab). Nunca copiar sus archivos.
- Lo que no tiene fuente en la carpeta (comandos y salidas de IOS, valores por defecto) lleva `<div class="note verificar">` o `verificar: true` en el lab.
- Datos sin fuente que no se comprueban en Packet Tracer (comandos de Linux, hipervisores, dúplex) llevan `<div class="note verificar sin-fuente">` (rótulo "A verificar: sin fuente en la carpeta") o `verificar: 'sin-fuente'` en el lab.
- Labs con `sudo`: se escriben, se marcan `sudo: true` y se anotan en "Probar en local".

## Motor (fase 0)
Formato de una lección (`src/lecciones/<id>.js`, registrada en `src/temario.js`):

| Campo | Qué es |
|---|---|
| `id`, `unidad`, `title`, `keywords`, `tldr`, `goals` | Identidad y cabecera. El `id` es la clave del progreso guardado: no cambiarlo después de publicar. |
| `body` | HTML con el molde problema → funcionamiento → captura → comandos → lab → mirada SOC → RFC. `<!--lab-->` y `<!--juegos-->` marcan dónde van esas partes. |
| `lab` | Plantilla de lab guiado (`src/estudio/plantillas.js`): `titulo, herramienta, sudo, verificar, enunciado, topologia, pasos[], verificacion, solucion, jeremy[]`. |
| `juegos` | Ids de `src/juegos/indice.js`. |
| `quiz` | 5 a 8 preguntas `{ q, o[], a, e }`. Con 70 % o más la lección queda completada (`localStorage`, clave `ra-quiz`). |
| `tarea` | `{ titulo, escenario, entregables[], criterios[], solucion }`. Una por unidad, en la lección que cierra la unidad. |
| `sources` | Fuentes al pie: `{ title, ref (archivo en la carpeta), url, points[] }`. |

Juego: `{ id, titulo, intro, niveles[], generar(nivel) → ronda }`. Una ronda es de opción múltiple (`opciones`, `correcta`) o de texto (`validar`, `respuesta`, `placeholder`), con `html` y `explicacion`. La lógica va en funciones puras con su test en `tests/`.

## Fases
- [x] **Fase 0**: motor común y migración de ARP
  - [x] Cuestionario con corrección inmediata, explicación y puntaje (`src/estudio/cuestionario.js`)
  - [x] Progreso por lección y por unidad en `localStorage`, con barras en el índice y en la portada (`src/estudio/progreso.js`)
  - [x] Marco de juegos con niveles, rondas al azar y mejor racha por nivel (`src/juegos/marco.js`)
  - [x] Plantillas de lab guiado y de tarea con criterios de autocorrección (`src/estudio/plantillas.js`)
  - [x] Lección ARP migrada: lab en plantilla, juego "Tabla ARP bajo ataque", 8 preguntas y tarea "Internet anda lento en una sola PC"
  - [x] Tests del motor (`npm test`) y prueba de punta a punta en Firefox headless
- [x] **Fase 1**: unidad 0 (5 lecciones, 2 juegos, 2 labs, tarea; 8 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 2**: unidad 1 (7 lecciones, 2 juegos, 2 labs, tarea; 11 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 3**: unidad 2 (8 lecciones nuevas + ARP, 2 juegos nuevos, 1 lab nuevo, tarea de unidad; 14 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 4**: unidad 3 (6 lecciones, 2 juegos, 1 lab con containerlab, tarea de unidad; 17 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 5**: unidad 4 (6 lecciones, 2 juegos, 1 lab en Packet Tracer, tarea de unidad; 20 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 6**: unidad 5 (7 lecciones, 2 juegos, 2 labs, tarea de unidad; 23 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 7**: unidad 6 (5 lecciones, 1 juego, 2 labs, tarea de unidad; 25 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 8**: unidad 7 (5 lecciones, 2 juegos, 1 lab con namespaces, tarea de unidad; 28 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 9**: unidad 8 (5 lecciones, 1 juego, 1 lab con Zeek sin sudo, tarea de unidad; 30 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 10**: unidad 9 (6 lecciones, 1 juego, 1 lab con containerlab + FRR (sudo), tarea de unidad; 32 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 11**: unidad 10 (6 lecciones, 1 juego, 2 labs (namespaces y netlab + FRR, los dos con sudo), tarea de unidad; 34 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 12**: unidad 11 (5 lecciones, 2 juegos, 2 labs (Packet Tracer y Docker Compose con sudo), tarea de unidad; 37 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 13**: unidad 12 (5 lecciones, 1 juego, 1 lab de containerlab + Ansible con sudo, tarea de unidad; 39 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 14**: integradores N1, N2 y N3, y desafíos de captura, como unidad 13 (4 lecciones, 1 juego con 16 desafíos, 3 labs (Packet Tracer, namespaces con sudo, netlab + FRR con sudo), tarea de unidad; 40 tests; Firefox headless en escritorio y 390 px)
- [x] **Fase 15**: revisión global (enlaces, avisos "a verificar", Firefox headless, accesibilidad, móvil); 41 tests
  - [x] Enlaces internos `#/id` de cuerpo, labs, tareas y quiz: todos existen. `target="_blank"` siempre con `rel="noopener"`
  - [x] 84 URL externas: 83 responden 200; la guía de campus de Cisco da 403 a clientes automáticos (revisar a mano en el navegador)
  - [x] Rutas `ref` de las fuentes: todas existen en la carpeta (salvo "externo", Modulando Ando, y una con comodín en `wireshark`)
  - [x] HTML balanceado, sin `h1` en el contenido, cada lección con "Mirada SOC", unidades con tarea en la última lección, todo juego usado por una lección, labs con `sudo` anotados en "Probar en local"
  - [x] Avisos "a verificar" (183, 123 sin fuente) cruzados con las listas de abajo: se sumaron gre, vrf-lite y troubleshooting (IOS) y cidr (Linux)
  - [x] Firefox headless: las 81 lecciones, la portada y una ruta inexistente a 1280 y 390 px, jugando todos los niveles, respondiendo el quiz y abriendo soluciones; sin desborde ni `undefined`. Accesibilidad: imágenes con `alt`, botones y enlaces con nombre, ids únicos, campos con etiqueta, un `h1` por página, títulos sin saltos, tablas con `th`. Búsqueda, tema oscuro y foco de teclado probados
  - [x] Bug encontrado y corregido: el lab de `zeek` tenía `sort -t$'\t'`, y `String.replace` interpretaba `$'` como "el resto del texto": la segunda mitad del lab aparecía después de "Para leer más". Ahora el cuerpo se arma en `htmlCuerpo` (plantillas.js) con reemplazo por función, y un test lo cubre para todas las lecciones
  - [ ] Pendiente para el autor: contraste de colores con una herramienta (axe o el inspector de accesibilidad de Firefox), lector de pantalla real, y los labs de "Probar en local" y "A verificar"
- [x] **Fase 16**: completar lo flojo; 46 tests
  - [x] Lecciones nuevas: `netflow` y `security-onion` (unidad 8), `wan` (DMVPN y SD-WAN, unidad 11)
  - [x] Juegos nuevos: `vlan-tag` (en `vlan`), `filtro-wireshark` (en `wireshark`), `ike-fase` (en `ipsec`), `vrf` (en `vrf-lite`), con funciones puras y tests
  - [x] Labs nuevos: `etherchannel` (bonding 802.3ad), `estaticas` (default flotante), `switch-aprende` (bridge), `tabla-ruteo` (ip route get, ECMP), `cidr` (resumen y blackhole), `icmpv6-ndp` (NDP, DAD, Packet Too Big), `syslog` (logger y PRI), `wan` (desigualdad triangular con netem), `netflow` (Suricata sobre http.cap), `security-onion` (Import), `gestion` (ip -j y jq), `ia-operaciones` (tres pedidos), `campus` (Packet Tracer). Los de namespaces se probaron con `unshare -rn` (sin sudo real)
  - [x] Secciones nuevas: path MTU discovery, PLPMTUD y MSS en `icmp`; multicast e IGMP en `especiales`; PoE y AP en `puertos-acceso`; MEC y captura LACP en `etherchannel`
  - [ ] Pendiente: revisar en Firefox headless las rondas de los juegos nuevos a 390 px; correr los labs de Suricata y Security Onion

## Unidades
Cada unidad: lecciones (cada una con quiz), 1 o 2 juegos, 1 lab guiado y 1 tarea. Entre paréntesis, el tema del temario CCNA v2.0 y las fuentes principales del INDICE.

### Unidad 0: Entorno y capa física (N1)
- [x] `banco-de-trabajo`: Packet Tracer, namespaces de Linux, containerlab + FRR. Lab: dos LAN y un router con namespaces (sudo)
- [x] `capas`: modelos de capas, encapsulamiento y demultiplexación (SA §1.3, CNP3). Captura: jerarquía de http.cap y túneles de The Ultimate PCAP
- [x] `medios`: medios, codificación, rendimiento, hubs y dominios de colisión (SA §1.5, §2.1, §2.2, §2.6; CNP3). Captura: tiempo de bit en arp-storm
- [x] `virtualizacion`: VM, contenedores, switches virtuales, VLAN y VXLAN (SA perspectiva cap. 3, RFC 7348). Captura: trama VXLAN 34506
- [x] `cli-ios`: modos, running/startup, seguridad básica y SSH (todo IOS "a verificar"). Captura: sesión Telnet con contraseña en claro
- [x] Juegos: **Encapsulá** (`capas`: capa de cada protocolo, orden de cabeceras, túneles y demultiplexación) · **¿Cuánto tarda el paquete?** (`medios`: propagación + transmisión + cola). Reemplaza a "Leé `show interfaces`": los contadores de IOS no tienen fuente y la fórmula de latencia sí (SA §1.5.1)
- [x] Lab: primera red en Packet Tracer (PC, switch, router; hostname, contraseñas, usuario local, SSH, guardar). Jeremy: CCNA Day 04 y Day 42
- [x] Tarea (en `cli-ios`): "La sucursal que tarda": respaldo contra ventas en un enlace de 1200 km, y Telnet contra SSH

### Unidad 1: Direccionamiento IPv4 y subnetting (N1)
- [x] `ipv4-direcciones`: direcciones, máscaras y prefijos (CCNA 1.3; CNP3 principles_network, SA §3.3.3)
- [x] `subnetting`: subnetting y VLSM (SA §3.3.5)
- [x] `cidr`: CIDR y sumarización (RFC 4632)
- [x] `especiales`: privadas y de uso especial (RFC 1918, 6890)
- [x] `cabecera-ipv4`: cabecera IPv4 y fragmentación (RFC 791; captura ipv4frags; Kurose lab IP)
- [x] `icmp`: ICMP, ping y traceroute (RFC 792)
- [x] `diag-cliente`: diagnosticar la configuración IP de un cliente (CCNA 1.3, 1.6)
- [x] Juegos: **Subnetting a mano** (`subnetting`: red, broadcast, rango, hosts o máscara, de texto; niveles por octeto de corte) · **Leé la cabecera IPv4** (`cabecera-ipv4`: TTL, protocolo, largos, direcciones y fragmentación sobre un hex generado con checksum real)
- [x] Labs: plan VLSM en Packet Tracer (en `subnetting`; Jeremy CCNA Day 08 y 15) · fragmentación con MTU 1000 y `ping -s`/`-M do` entre namespaces (en `cabecera-ipv4`, sudo; Jeremy ENCOR 004). ENCOR 011 y 012 no se nombran: ICMP no tiene lab propio
- [x] Tarea (en `diag-cliente`): plan VLSM de 172.20.0.0/22 para cuatro sedes, resumen a anunciar y un ticket de máscara /24 en una red /26

### Unidad 2: Switching, VLAN, STP, EtherChannel (N1)
- [x] `ethernet`: Ethernet y la trama (CNP3 protocols_ethernet)
- [x] `switch-aprende`: cómo aprende y reenvía un switch (CNP3 protocols_lan)
- [x] `arp`: ARP, de la IP a la MAC (RFC 826; arp-storm; SA §3.3.6) **lección modelo**
- [x] `vlan`: VLAN y trunks 802.1Q, DTP y VTP (CCNA 2.1; captura vlan)
- [x] `inter-vlan`: ruteo entre VLAN y SVI (CCNA 2.1.d)
- [x] `stp`: STP y Rapid PVST+: roles, estados, PortFast y guards (CCNA 2.5; captura stp)
- [x] `etherchannel`: EtherChannel y LACP (CCNA 2.1.c)
- [x] `cdp-lldp`: CDP y LLDP para validar la documentación (CCNA 2.3; capturas cdp y lldp)
- [x] `puertos-acceso`: puertos de acceso para PC, teléfonos IP, AP y PoE (CCNA 2.2)
- [x] Juegos: **Tabla ARP bajo ataque** · **El switch que aprende** (`switch-aprende`: por qué puertos sale cada trama; en difícil, dos VLAN con una tabla cada una) · **Elegí el root bridge** (`stp`: raíz, puerto raíz y puerto bloqueado con el orden de BPDU y los costos 802.1D de CNP3)
- [x] Lab: VLAN, trunks y STP en Packet Tracer (en `stp`; Jeremy CCNA Day 16, 17, 20, 21, 22); ARP mantiene el suyo en namespaces
- [x] Tarea (en `puertos-acceso`): "La red se cae cada vez que alguien enchufa algo": bucle por un switchito con dos cables, VLAN mal asignada y raíz de STP por defecto. La tarea vieja de ARP pasó a ser un "Caso para resolver" dentro de la lección, con su solución

### Unidad 3: Routing: estático, OSPFv2/v3, FHRP (N1)
- [x] `tabla-ruteo`: la tabla de ruteo: prefijo, distancia administrativa, métrica, longest prefix match (CCNA 3.1)
- [x] `estaticas`: rutas estáticas: default, de red, de host, flotantes, IPv4 e IPv6 (CCNA 3.2)
- [x] `dv-ls`: vector distancia y estado de enlace (CNP3 principles_dv, principles_linkstate)
- [x] `ospfv2`: OSPFv2 de área única: vecinos, router ID, punto a punto, DR/BDR (CCNA 3.3; RFC 2328; captura ospf)
- [x] `ospfv3`: OSPFv3 (RFC 5340)
- [x] `fhrp`: HSRP y VRRP (CCNA 3.4; RFC 2281, 5798)
- [x] Juegos: **Longest prefix match** (`lpm`, en `tabla-ruteo`: rutas anidadas sobre una misma base; fácil con /8, /16 y /24) · **Camino OSPF por costo** (`ospf-costo`, en `dv-ls`: costo total con Dijkstra y, en difícil, siguiente salto; descarta topologías con empate)
- [x] Lab: OSPF entre tres routers FRR con containerlab (en `ospfv2`; se clona ospf-basics, MIT, no se copia; sudo). Jeremy: CCNA Day 26 a 28
- [x] Tarea (en `fhrp`): "La factura del 4G y el router que no tiene vecinos": flotante con distancia 100 contra OSPF, Hello 30/120 contra 10/40 y HSRP sin tracking

### Unidad 4: IPv6 (N1–N3)
- [x] `ipv6-direcciones`: notación, abreviado y prefijos (CCNA 1.4; RFC 4291)
- [x] `ipv6-tipos`: tipos de direcciones y EUI-64 modificado (RFC 4291)
- [x] `cabecera-ipv6`: cabecera y extensiones (RFC 8200)
- [x] `icmpv6-ndp`: ICMPv6 y Neighbor Discovery: el ARP de IPv6 (RFC 4443, 4861; captura v6)
- [x] `slaac-dhcpv6`: SLAAC y DHCPv6 (RFC 4862, 8415)
- [x] `ipv6-seguridad`: rutas estáticas IPv6 y RA guard (CCNA 4.7.d)
- [x] Juegos: **Abreviar y expandir IPv6** (`ipv6-notacion`, en `ipv6-direcciones`: la forma más corta se valida expandiendo y comparando el largo, así acepta mayúsculas) · **Generá la dirección EUI-64** (`eui64`, en `ipv6-tipos`: identificador, link-local o global; en difícil, MAC locales)
- [x] Lab: dual stack con SLAAC y rutas estáticas IPv6 en Packet Tracer (en `slaac-dhcpv6`; termina con DHCPv6 sin estado). Se eligió Packet Tracer y no namespaces porque Linux necesita radvd para mandar RA. Jeremy: CCNA Day 31 a 33
- [x] Tarea (en `ipv6-seguridad`): "Dual stack en tres sedes (y el piloto que salió raro)": plan /64 por sede y VLAN, estáticas, un RA falso desde un puerto de usuario y una estática de Central que arma un bucle

### Unidad 5: Servicios: DHCP, DNS, NAT, NTP, SNMP, Syslog (N1)
- [x] `dhcp`: DHCPv4: cliente, servidor y relay (CCNA 1.7; RFC 2131; SA §3.3.7; captura dhcp.pcap y relay/NAK de The Ultimate PCAP)
- [x] `dns`: DNS y sus registros: A, AAAA, CNAME, MX, NS, PTR (CCNA 4.4; RFC 1034, 1035; SA §9.3.1; captura dns.cap)
- [x] `ntp`: NTP (RFC 5905; captura: NTP de The Ultimate PCAP, servidor de estrato 1 con DCF77)
- [x] `snmp`: SNMP (CCNA 5.4; RFC 3411; SA §9.3.2; captura: v1, v2c, trap y v3 de The Ultimate PCAP)
- [x] `syslog`: Syslog y cómo leer sus mensajes (CCNA 5.6; RFC 5424; captura: syslog de IOS de The Ultimate PCAP)
- [x] `transferencia`: SSH, SFTP/SCP, FTP y TFTP (CCNA 4.2; sin RFC en la carpeta; captura: TFTP, FTP y SSH de The Ultimate PCAP)
- [x] `nat`: NAT y PAT (CCNA 4.3; RFC 3022; trazas de NAT de Kurose). Cierra la unidad
- [x] Juegos: **Ordená el DORA** (`dora`, en `dhcp`: qué mensaje sigue, incluido el NAK; IP de origen y destino con y sin bandera B, renovación y T1/T2; con relay, destino y giaddr) · **Seguí la resolución DNS** (`dns-resolucion`, en `dns`: a quién pregunta primero, qué le contestan, cuántas consultas; caché al azar, CNAME a otra rama y NXDOMAIN)
- [x] Labs: servidor DHCP y DNS con `dnsmasq` entre namespaces (en `dhcp`, sudo; Jeremy CCNA Day 38 y 39) · DHCP, PAT y NAT estático en Packet Tracer (en `nat`; Jeremy CCNA Day 39, 44 y 45)
- [x] Tarea (en `nat`): "Los usuarios nuevos no navegan": VLAN nueva sin `ip helper-address` ni ámbito, sin `ip nat inside` y fuera de la ACL del PAT, y dos logs sin NTP que no se pueden alinear

### Unidad 6: Seguridad de la red: ACL, L2, AAA, IPsec (N1–N2)
- [x] `firewall`: políticas y tipos de firewall (NIST 800-41r1; captura: log de sesión NetScreen de The Ultimate PCAP)
- [x] `acl`: ACL estándar, extendidas, numeradas y con nombre (CCNA 4.6; sin fuente conceptual; captura: log de la ACL vty-access)
- [x] `seguridad-l2`: port security, DHCP snooping, DAI y storm control (CCNA 4.7; RFC 2131 §7, RFC 826; captura: DORA por relay)
- [x] `aaa`: usuarios locales, RADIUS y TACACS+ (CCNA 4.1; RFC 2865, 8907; captura: RADIUS y TACACS+ de The Ultimate PCAP)
- [x] `ipsec`: IPsec y VPN de sitio a sitio y de acceso remoto (CCNA 4.5; RFC 4301, 7296; captura: IKEv2 + ESP por IPv6 y NAT-T). Cierra la unidad
- [x] Juegos: **¿Pasa o no pasa?** (`acl-pasa`, en `acl`: estándar, extendidas y wildcards raras; primera coincidencia o deny implícito)
- [x] Labs: firewall con estado en `vyos-firewall-basics` (en `firewall`, containerlab, sudo) · ACL y seguridad de capa 2 en Packet Tracer (en `seguridad-l2`; Jeremy CCNA Day 35, 42, 49, 50 y 51)
- [x] Tarea (en `ipsec`): "La política de tres zonas": matriz de zonas, cuatro ACL con nombre justificando el orden, y los errores de las ACL del pasante (permit any arriba, sentido out, VPN sin ESP ni 4500, sin respuestas)

### Unidad 7: Captura y análisis de tráfico (N1–N2)
- [x] `wireshark`: captura, filtros de captura y de visualización (Wireshark User's Guide; captura: http.cap)
- [x] `udp`: UDP (RFC 768, RFC 1122 §4.1.3; captura: DNS de http.cap y traceroute por UDP de The Ultimate PCAP)
- [x] `tcp`: TCP: handshake, secuencia, ventana y cierre (RFC 9293; captura: traza TCP de Kurose y cierres de 200722_tcp_anon)
- [x] `conversaciones`: seguir una conversación y extraer objetos (WSUG; captura: http.cap y 200722_tcp_anon)
- [x] `captura-grande`: orientarse en una captura grande (Ultimate PCAP, solo datos de la ficha). Cierra la unidad
- [x] Juegos: **¿Qué protocolo es?** (`que-protocolo`, en `wireshark`: 24 paquetes reales de las fichas, con Info, solo cabeceras y trampas) · **Flags del handshake TCP** (`tcp-flags`, en `tcp`: flags del próximo segmento, seq y ack absolutos, RST a puerto cerrado; el modelo se comprueba contra las trazas)
- [x] Lab: una conexión TCP entre namespaces con `nc` y `tcpdump`: handshake, datos, cierre, puerto cerrado y filtrado (en `tcp`, sudo); enlace a los labs TCP y UDP de Kurose. Jeremy: CCNA Day 30 (flashcards) y ENCOR 005
- [x] Tarea (en `captura-grande`): "¿Qué hizo el usuario en estos cuatro segundos?" sobre http-wireshark-trace4-1 (Kurose, enlazada): página y PNG por HTTP, imagen redirigida a HTTPS, OCSP, conexión sin usar y ruido de fondo; evidencia contra inferencia

### Unidad 8: Monitoreo y detección: NSM y SOC (N2)
- [x] `nsm`: NSM y el trabajo del SOC (Zeek About: los cuatro tipos de datos; Security Onion: visibilidad, norte-sur/este-oeste, recorrido, 540 GB/día a 50 Mbps; NIST 800-94 §4.2.2: sensores; captura: tls-wireshark-trace1 como transacciones)
- [x] `zeek`: Zeek y sus logs: conn, dns, http, ssl, weird y notice; conn_state e history; pivotear con el uid (Zeek docs, CC BY; ejemplos de testmyids.com, TLS 1.3 y ESNI de la propia documentación)
- [x] `suricata`: Suricata: reglas y EVE JSON (docs CC BY-NC: solo resumir; reglas de ejemplo propias; prueba de testmynids.org de la guía rápida; NIST 800-94 §2.2–2.3: métodos, FP/FN, ajuste, evasión)
- [x] `tls-dns-cifrado`: TLS 1.3, DoT y DoH vistos por el analista (RFC 8446, 7858, 8484; Zeek ssl.log con ECH; captura: tls-wireshark-trace1 de Kurose)
- [x] `incidentes`: respuesta a incidentes e IDPS (NIST 800-61r3 con CSF 2.0, 800-94; Security Onion Alerts/Cases). Cierra la unidad
- [x] Juegos: **Triage de alertas** (`triage`, en `suricata`: escaneo, ataque web, fuerza bruta SSH, túnel DNS, beaconing y descarga de .exe; falso positivo, verdadero sin impacto o escalar; en difícil, líneas de ruido)
- [x] Lab: Zeek sobre tls-wireshark-trace1 (`zeek -r` o la imagen `zeek/zeek:lts` con podman/docker, sin sudo; en `zeek`): conn_state, ROT13 de Sophos, TLS 1.2 contra 1.3, pivotear con el uid. Security Onion queda como lectura
- [x] Tarea (en `incidentes`): "Triage de tres alertas": túnel DNS que es el antivirus en ROT13 (FP), fuerza bruta SSH exitosa en el bastión con subida y barrido del 445 (incidente con línea de tiempo y contención) y path traversal con 404 (sin impacto)

### Unidad 9: BGP y routing de Internet (N3)
- [x] `sistemas-autonomos`: dominios stub y de tránsito, IXP, cliente-proveedor y costo compartido, exportación y LOCAL_PREF por relación, caminos asimétricos (CNP3 protocols_bgp; RFC 4271 §1.1)
- [x] `sesiones-bgp`: TCP 179, OPEN/UPDATE/KEEPALIVE/NOTIFICATION, Hold Time, estados, RIB, eBGP e iBGP (AS_PATH vacío, NEXT_HOP, sin reenvío entre pares internos) (RFC 4271; CNP3; captura bgp.pcap)
- [x] `mejor-ruta`: atributos y proceso de decisión de RFC 4271 §9.1.2; LOCAL_PREF para salir, prepending/MED/más específicos para entrar (CNP3 local-pref; captura bgp.pcap)
- [x] `politicas`: RFC 7454 (ACL al 179, TCP-AO/MD5, GTSM, filtros de prefijos, máximo de prefijos, AS_PATH, red hoja multihomed); CNP3 (originar estáticamente)
- [x] `rpki`: ROA, VRP, origen de una ruta, Valid/Invalid/NotFound con ejemplos, AS0, lo que no frena (RFC 6811; RFC 7454 §6.1.2.2.2)
- [x] `flowspec`: ruta de descarte, filtros, D/RTBH, S/RTBH, FlowSpec (componentes, acciones, validación, límites) (Day One, solo resumido). Cierra la unidad
- [x] Juegos: **Mejor ruta BGP** (`bgp-mejor-ruta`, en `mejor-ruta`: fácil LOCAL_PREF y AS_PATH; medio ORIGIN, MED y eBGP; difícil NEXT_HOP inalcanzable, AS_SET, MED de AS distintos, costo y router ID). Función pura `mejorRuta` con tests
- [x] Lab: `bgp-ebgp-basics` de containerlab-free-labs con FRR (en `sesiones-bgp`, sudo): sesiones, AS_PATH, el lazo del AS 100 partido y `allowas-in`, NOTIFICATION al apagar un vecino. bgplab queda recomendado (enlace)
- [x] Tarea (en `flowspec`): "La política BGP de una PyME con dos proveedores": filtros, preferencias, protección de sesiones, ROA, caída del principal y plan ante DDoS con FlowSpec/RTBH

### Unidad 10: MPLS, VPN L3 y overlays (N3)
- [x] `gre`: túneles y GRE (Systems Approach §3.3.9; captura: túnel GRE y keepalive de The Ultimate PCAP 20741–20752; RFC 2784 no está)
- [x] `mpls`: etiquetas, LSP, push, swap y pop, cabecera, PHP, TTL, ruteo explícito (Systems Approach §4.4; RFC 3031; Day One; captura mpls-basic)
- [x] `ldp`: upstream/downstream, distribución y retención, sesión LDP, LDP sigue al IGP, sincronización, RSVP-TE (RFC 3031; Day One, solo resumir; captura: sesión LDP de The Ultimate PCAP 960–986)
- [x] `vrf-lite`: VRF por interfaz, direcciones superpuestas, VRF-lite con subinterfaces, route leaking (RFC 4364 §3.1; Day One; Systems Approach)
- [x] `l3vpn`: CE, PE y P, RD, RT, etiqueta VPN y de transporte, seguridad del plano de datos (RFC 4364; Day One)
- [x] `vxlan-evpn`: VXLAN (formato, VTEP, BUM, MTU, seguridad) y EVPN (MP-BGP, rutas tipo 2 y 3); comparación de las tres soluciones (RFC 7348, 7432; Systems Approach; captura VXLAN de The Ultimate PCAP 34505–34588). Cierra la unidad
- [x] Juegos: **Seguí el paquete por el LSP** (`lsp`, en `ldp`: pila salto a salto u operación de un router; fácil sin PHP, medio con PHP, difícil con etiqueta VPN). Funciones puras `pilas` y `operacion` con tests
- [x] Lab: túnel GRE entre dos namespaces con un "Internet" en el medio (en `gre`, sudo; Jeremy CCNA Day 53) y VPN de capa 3 con `netlab-examples/MPLS/vpn-simple` en FRR (en `l3vpn`, sudo; Jeremy: mazo Anki ENCOR 038)
- [x] Tarea (en `vxlan-evpn`): "Dos clientes con las mismas direcciones sobre un mismo backbone": VRF, RD y RT (con servicio de respaldo compartido), qué sabe P1, pila de etiquetas, aislamiento, elección de tecnología y riesgos

### Unidad 11: Diseño: campus, WAN, QoS, Zero Trust (N3)
- [x] `campus`: tres capas, modularidad y dominio de falla, dos o tres capas (N·2 contra N·(N−1)/2), sobresuscripción con los ejemplos de la guía, capa 2 tradicional / acceso ruteado / distribución simplificada / overlay (guía Cisco, solo resumida; sin captura)
- [x] `wlan`: bandas, canales, CSMA/CA, nodo oculto, RTS/CTS, sondeo y asociación, modelos de controladora, RRM, WPA2/WPA3/OWE/PMF, invitados, AP intrusos (SA §2.7; guía Cisco; captura: traza `carioca_Iphone_association` de Kurose, beacons y asociación 943–971)
- [x] `qos`: tiempo real y elásticas, IntServ/DiffServ, campo DS, Default/CS/EF/AF, borde e interior, clasificador/medidor/marcador/conformador/descartador, prioridad con límite, WFQ, WRED (RFC 2474, 2475; SA §6.5; captura: llamadas VoIP de The Ultimate PCAP 13040–19525, EF solo desde el proveedor)
- [x] `alta-disponibilidad`: stack, supervisor redundante, StackWise Virtual, MEC, SSO/NSF, SMU/ISSU/GIR/FSU, HA SSO y N+1 de WLC, WAN redundante, BFD (guía Cisco; NIST §4.1 y §5.2; captura: sesión BFD de The Ultimate PCAP 23630–23637)
- [x] `zero-trust`: perímetro y movimiento lateral, zona de confianza implícita, siete principios, PE/PA/PEP, planos de control y datos, tres enfoques, migración, amenazas (NIST SP 800-207). Cierra la unidad
- [x] Juegos: **Diseño en tres capas** (`tres-capas`, en `campus`: fácil función → capa; medio enlaces con y sin núcleo; difícil sobresuscripción) · **Clasificá el tráfico** (`qos-clase`, en `qos`: fácil aplicación → DSCP; medio nombre ↔ valor; difícil byte DS en hex, precedencia y descarte AF). Funciones puras `enlaces`, `sobresuscripcion`, `valorDscp`, `nombreDscp`, `byteTos`, `precedencia` con tests
- [x] Lab: QoS en Packet Tracer (en `qos`: marcar EF en el borde con una ACL, `priority` en el serial, contadores; Jeremy CCNA Day 46 y 47) y `zero-trust-fundamentals` (en `zero-trust`, Docker Compose, sudo para docker/tcpdump: PEP y PE/PA, JWT, revocación, audit_logs, TLS ausente). Jeremy Day 58 (WLAN) y Anki ENCOR 008/009 recomendados en el texto; SDM (Anki 010) no se trató
- [x] Tarea (en `zero-trust`): "Un campus de tres edificios con voz que no se corta": capas, sobresuscripción normal y con falla, distribución simplificada, SSID y seguridad, QoS y reserva de voz en el WAN, alta disponibilidad y un primer paso de Zero Trust

### Unidad 12: Operación y automatización (N1–N3)
- [x] `gestion`: por equipo, nube, controlador (norte/sur, DNA Center y Prime según la guía de Cisco), automatización, IaC; datos estructurados (gathered/parsed); leer, respaldar, comparar, cambiar (CCNA 5.3; nube e IaC sin fuente)
- [x] `ansible`: nodo de control, inventario, playbook, network_cli; ios_command, ios_config (backup, save_when, diff_against, intended_config), ios_facts, módulos de recursos y sus 7 estados con el ejemplo de ios_vlans; idempotencia con comandos completos (docs cisco.ios, GPL: solo resumidas)
- [x] `playbooks`: raw contra FRR (sin Python), register, changed_when, when, delegate_to, assert; PLAY RECAP como "captura"
- [x] `ia-operaciones`: asistente vs agente, las cuatro partes del pedido, elegir entre pedidos, verificar la salida; mirada SOC con NIST SP 800-207 §5.7 (NPE) e inyección por los datos (CCNA 5.1, 5.2; el resto sin fuente)
- [x] `troubleshooting`: seis pasos, abajo/arriba/medio/seguir el camino, línea de base; captura: traceroute6 con bucle en la vuelta (CNP3, adaptado); debug acotado en IOS; ejercicios de ospf-basics. Jeremy ENCOR 013 (Debug) recomendado en el texto. Cierra la unidad
- [x] Juegos: **Completá el playbook** (`playbook`, en `ansible`: fácil módulo, medio parámetro, difícil estado mirando las VLAN antes y después). Funciones puras `aplicarEstado` y `armarEstado` con tests
- [x] Lab (en `playbooks`): Ansible con `raw` contra los tres FRR de `ospf-basics` (imagen frr-ssh, usuario labshell, puertos 2221–2223): leer, respaldar con `copy` delegado, cambio idempotente con `when`, control con `assert`
- [x] Tarea (en `troubleshooting`): "Respaldos diarios y un control de cumplimiento" para 40 equipos IOS: inventario y credenciales, respaldo con `backup_options`, cinco reglas con `assert` y `diff_against: startup`, comprobar que no cambia nada, seguridad y uso de los respaldos

## Fase 14: integradores y desafíos de captura
Se armó como **unidad 13** ("Integradores y desafíos de captura", N1–N3, paleta `final`). El test del temario pasa a 14 unidades y la portada lo menciona.
- [x] `integrador-n1`: pyme con dos sedes en Packet Tracer: VLSM de 192.168.10.0/24 (50, 25, 20, 5 y 2 hosts), VLAN y trunk, router-on-a-stick, OSPF con `default-information originate`, DHCP en R1 y R2, NAT con sobrecarga, ACL Ventas ↔ Administración, SSH con `access-class`, port security `restrict`. Lab con solución completa (verificar: true). Jeremy: CCNA Mega Lab
- [x] `integrador-n2`: el estudiante genera su captura (tres namespaces, tráfico normal, `nmap -sS`, ARP con `arping -U` después de apropiarse de 10.0.0.1) y la investiga: panorama, hechos con evidencia, línea de tiempo e informe (sudo, sin-fuente)
- [x] `integrador-n3`: bgplab `policy/a-locpref-route-map` (MIT) con FRR: encontrar y cortar el tránsito (AS_PATH `^$` de salida), preferencia local de entrada en c2 (la ruta por defecto primero, porque también tiene AS_PATH 65101), captura del ROUTE-REFRESH y los UPDATE con `nsenter` + `tcpdump`, falla del enlace principal (sudo, sin-fuente)
- [x] `desafios-captura`: método (panorama, filtro, campo, segundo camino) y el juego. Cierra la unidad con la tarea
- [x] Juego: **Desafíos de captura** (`desafios`, respuesta de texto): 16 preguntas sobre 11 capturas de la wiki de Wireshark (6 fáciles, 6 medias, 4 difíciles), respuestas sacadas con tshark. `normalizar` y `comprobar` con tests (MAC con guiones, mayúsculas, variantes como NXDOMAIN)
- [x] Tarea (en `desafios-captura`): "Tres desafíos con tus propias capturas" (DHCP, escaneo, ARP): pregunta con una sola respuesta, filtro y campo, segundo camino, explicación y privacidad

**TODO para el autor: generar las capturas propias.** Ninguno de estos comandos está probado acá (necesitan sudo). Guardar los `.pcap` en el repo solo si son tuyos, en `capturas/`.

Red base para los desafíos (tres namespaces en un bridge):
```sh
sudo ip link add br0 type bridge && sudo ip link set br0 up
for n in a b c; do
  sudo ip netns add $n
  sudo ip link add v$n type veth peer name v$n-br
  sudo ip link set v$n netns $n
  sudo ip link set v$n-br master br0 up
  sudo ip -n $n link set v$n up
done
sudo ip -n a addr add 10.0.0.1/24 dev va
sudo ip -n b addr add 10.0.0.2/24 dev vb
sudo ip -n c addr add 10.0.0.66/24 dev vc
```

1. `desafio-arp-spoof.pcap` (unidad 2 / N2): c se hace pasar por 10.0.0.1 ante b.
   ```sh
   sudo tcpdump -i br0 -w capturas/desafio-arp-spoof.pcap arp or icmp &
   sudo ip netns exec b ping -c 3 10.0.0.1
   sudo ip netns exec c arping -U -I vc -s 10.0.0.1 -c 5 10.0.0.1
   sudo ip netns exec b ping -c 3 10.0.0.1
   sudo kill %1
   ```
   Si `arping` no deja anunciar una IP ajena, alternativa: `scapy` con `sendp(Ether(dst="ff:ff:ff:ff:ff:ff")/ARP(op=2, psrc="10.0.0.1", hwsrc=<MAC de vc>, pdst="10.0.0.2"), iface="vc")` dentro del namespace c.
2. `desafio-tcp-scan.pcap` (unidad 7 / N2): una conexión normal y un escaneo SYN.
   ```sh
   sudo ip netns exec b nc -l -k 8080 &
   sudo tcpdump -i br0 -w capturas/desafio-tcp-scan.pcap tcp &
   echo hola | sudo ip netns exec a nc -q 1 10.0.0.2 8080
   sudo ip netns exec c nmap -sS -p 1-1024 10.0.0.2
   sudo kill %2 %1
   ```
3. `desafio-dhcp.pcap` (unidad 5): un DORA completo.
   ```sh
   sudo ip -n a addr flush dev va
   sudo ip netns exec b dnsmasq --no-daemon --bind-interfaces --interface=vb --dhcp-range=10.0.0.100,10.0.0.150,1h &
   sudo tcpdump -i br0 -w capturas/desafio-dhcp.pcap port 67 or port 68 &
   sudo ip netns exec a dhcpcd -4 -1 va
   sudo kill %2 %1
   ```
Limpieza: `for n in a b c; do sudo ip netns del $n; done; sudo ip link del br0`

## Probar en local (necesitan sudo)
- [ ] Lab ARP entre namespaces (`src/lecciones/arp.js`, campo `lab`)
- [ ] Lab "Dos LAN y un router con namespaces" (`src/lecciones/banco-de-trabajo.js`) y la captura con tcpdump del paso 4
- [ ] Lab "Fragmentación entre dos namespaces" (`src/lecciones/cabecera-ipv4.js`): que `ping -M do -s 972` pase y `-s 973` falle con MTU 1000, y lo que muestra tcpdump (flags [+], offset en bytes)
- [ ] Comandos de los desafíos de captura (arriba)
- [ ] Lab "Un servidor DHCP y DNS con dnsmasq entre namespaces" (`src/lecciones/dhcp.js`): que `/etc/netns/cli/resolv.conf` evite pisar el DNS del equipo; las opciones de `dnsmasq` (lease de 2 min como mínimo, `--local=/lab/`, `--address`); `dhcpcd -4 -B -C resolv.conf` y `dhclient -4 -d -v` dentro del namespace; que la renovación salga en unicast a los 60 s; NXDOMAIN para `nada.lab`
- [ ] Lab "OSPF entre tres routers FRR con containerlab" (`src/lecciones/ospfv2.js`): si `frr-ssh:latest` falta y `frrouting/frr:latest` alcanza; el `tcpdump` con `ip netns exec` sobre el contenedor; que r1 vea 10.0.3.0/24 por dos saltos (ECMP); que `ip ospf hello-interval 5` en r2 tire el vecino a los 40 s
- [ ] Lab "Un firewall con estado en VyOS con containerlab" (`src/lecciones/firewall.js`): que `br_netfilter` haga falta; nombres de los contenedores; que la configuración tenga el conjunto `WAN-LAN` con drop por defecto y reglas 10 y 20; la sintaxis `set firewall ipv4 name ... rule 30` de la versión de VyOS de la imagen (el README usa `show firewall zone-policy`, de versiones viejas); que `nc` de busybox escuche con `-l -p 8080`; `show configuration commands | match firewall` y `show firewall`
- [ ] Lab "Zeek sobre la traza TLS de Kurose" (`src/lecciones/zeek.js`, sin sudo pero no corrido acá: Zeek no está instalado y bajar la imagen con podman no se autorizó en la sesión): qué logs salen (¿`quic.log`, `x509.log`?), que la mayoría quede en `S1` y la de 34.226.161.166 en `OTH`, el estado de las que cierran con FIN y RST, que QUIC aparezca en `conn.log` como la de más bytes, que `ssl.log` traiga las 8 sesiones QUIC, y los comandos de `jq` del lab
- [ ] Lab "eBGP entre cuatro routers FRR con containerlab" (`src/lecciones/sesiones-bgp.js`): imagen `frr-ssh:latest` o `frrouting/frr:latest`; nombres `clab-bgp-ebgp-basics-rN`; que `show ip bgp summary` muestre prefijos recibidos; AS_PATH `200 300` y NEXT_HOP 10.1.1.2 en r1; que r1 no tenga 192.168.4.0/24 y lo tenga después de `neighbor 10.1.1.2 allowas-in 1` + `clear ip bgp 10.1.1.2 soft in`; NOTIFICATION y retiro al hacer `neighbor 10.2.2.2 shutdown` en r2
- [ ] Lab "Un túnel GRE entre dos sucursales con namespaces" (`src/lecciones/gre.js`): sintaxis `ip link add ... netns ... type veth peer name ... netns ...`; que `ip -n sa tunnel add` funcione; MTU 1476 de `gre1`; salida de tcpdump (`GREv0`); que 1448 pase y 1449 falle con `-M do`
- [ ] Lab "Una VPN de capa 3 con dos clientes en FRR (netlab)" (`src/lecciones/l3vpn.js`): que `netlab up -d frr -p clab` levante vpn-simple con VRF, LDP y VPN en FRR; si hace falta `modprobe mpls_router mpls_iptunnel`; `netlab connect` a FRR (¿vtysh o shell?); `netlab config` y `netlab report`; comandos `show vrf`, `show bgp ipv4 vpn`, `show mpls ldp neighbor`, `show mpls table`; nombre del contenedor e interfaz para tcpdump; que el enlace pe1–pe2 lleve solo la etiqueta VPN
- [ ] Lab "Verificar en cada pedido" (`src/lecciones/zero-trust.js`, Docker Compose): que `docker compose up -d --build` levante los tres servicios; el one-liner de Python que decodifica el JWT; los mensajes de error después de `/auth/logout` (API: "Invalid or expired token"; identidad: "Session not found or revoked"); `docker exec zt-mongodb mongosh zero_trust --quiet --eval ...` (¿mongosh está en mongo:7.0.14?); que `tcpdump -A` muestre la contraseña y el token en claro
- [ ] Lab "Una conexión TCP entre dos namespaces" (`src/lecciones/tcp.js`): `nc -l -p 8080` contra `nc -l 8080` (OpenBSD); qué segmentos muestra `tcpdump -n -S`; si el servidor cierra solo con Ctrl+D del cliente; estados en `ss -tan`; RST con seq 0 y ack = ISN + 1; que `iptables` funcione dentro del namespace (o usar `nft`) y los reintentos del SYN (1, 2, 4 s)
- [ ] Lab "Ansible contra tres routers FRR" (`src/lecciones/playbooks.js`): que `./build-frr-ssh.sh` arme la imagen; SSH como `labshell`/`cisco` a 127.0.0.1:2221–2223 con `sshpass` y `host_key_checking = False`; que `raw` con `sudo vtysh -c ... -c ...` configure; que `copy` con `delegate_to: localhost` escriba en `respaldos/` relativo a la carpeta del playbook; los números del PLAY RECAP de la solución (ok=3 en leer, changed/skipped en syslog); que `log syslog informational` no esté en las configuraciones del lab
- [ ] Lab "El caso del bridge" (`src/lecciones/integrador-n2.js`): que `arping -U -I vc -c 5 10.0.0.1` anuncie después de `ip -n c addr add 10.0.0.1/32 dev vc`; que b cambie su entrada ARP y el ping final llegue a c; los RST de `nmap -sS`; que el escaneo de `1-1024,8080` encuentre solo el 8080; el campo `arp.duplicate-address-detected`; estados `REJ`/`S0` en `conn.log`; que `zeek-cut` lea de stdin; los tiempos de la línea de tiempo de la solución
- [ ] Lab "Dos proveedores, una política y una falla" (`src/lecciones/integrador-n3.js`): que `netlab up` levante FRR con la imagen por defecto (y `topology.4-router.yml`); que `netlab connect` entre a vtysh; sintaxis de FRR (`bgp as-path access-list ... seq 5 permit ^$`, `ip prefix-list`, `route-map ... set local-preference`, `neighbor ... route-map ... in/out`, `clear bgp ipv4 unicast ... soft in/out`, `show bgp ipv4 unicast neighbors ... routes/advertised-routes`); que c1 anuncie de entrada rutas de 65101 a x1 (el tránsito); que la interfaz hacia x2 en c2 sea `eth2` y hacia x1 en c1 `eth1`; que `soft in` mande ROUTE-REFRESH; que c2 deje de anunciar por iBGP lo que no usa; el comportamiento al tirar eth1

- [ ] Labs de la fase 16 con `ip netns` y sudo real (probados solo con `unshare -rn`): `etherchannel`, `estaticas`, `switch-aprende`, `tabla-ruteo`, `cidr`, `icmpv6-ndp`, `syslog`, `wan`
- [ ] Lab de `netflow` (Suricata no está instalado acá: campos `netflow.pkts`/`bytes` y cantidad de registros) y de `security-onion` (necesita una instalación Import)

## A verificar en Packet Tracer
- [ ] campus: el lab de capa 2 tradicional contra acceso ruteado (HSRP, puertos bloqueados, pings perdidos al cortar un uplink)
- [ ] wan: sintaxis de DMVPN y de `ip tcp adjust-mss` en IOS
- [ ] ARP: comandos de IOS de "Comandos", salida de `show ip arp` de la tarea, configuración de DAI en "Mirada SOC"
- [ ] cli-ios: modos y prompts, todos los comandos de "Comandos", el lab completo (incluidos `telnet`/`ssh -l` desde la PC y `show ip ssh`) y la pregunta sobre `transport input ssh`
- [ ] medios: `show interfaces g0/0` (qué contadores muestra)
- [ ] ipv4-direcciones: `ip address` con máscara en decimal y `show ip interface brief`
- [ ] subnetting: el lab VLSM completo, `show ip route connected` y el mensaje de IOS al configurar subredes superpuestas
- [ ] cidr: `show ip route <destino>` y la ruta a `Null0`
- [ ] gre: sintaxis IOS del túnel (`interface tunnel`, `tunnel source`, `tunnel destination`, `keepalive`)
- [ ] vrf-lite: sintaxis IOS (`vrf definition`, `vrf forwarding` borra la IP de la interfaz)
- [ ] troubleshooting: `debug ip ospf adj`/`hello`, `terminal monitor`, `undebug all`, `show debugging`, `show processes cpu sorted`, `logging buffered`
- [ ] icmp: símbolos de `ping` de IOS (`!`, `.`, `U`) y `traceroute`
- [ ] switch-aprende: `show mac address-table` y el tiempo de envejecimiento por defecto
- [ ] vlan: VLAN nativa, DTP, VTP y los comandos de acceso y trunk
- [ ] inter-vlan: router-on-a-stick, SVI con `ip routing` y cuándo una SVI queda arriba
- [ ] stp: el lab completo; Rapid PVST+ (roles alternativo y backup, estados), extended system ID y prioridades en múltiplos de 4096, PortFast, BPDU guard, root guard, loop guard y `show spanning-tree`
- [ ] etherchannel: toda la lección (no tiene fuente conceptual): modos LACP/PAgP/on, requisitos, hash y comandos
- [ ] cdp-lldp: `show cdp neighbors [detail]`, `lldp run` (¿viene apagado?), `no cdp enable`
- [ ] puertos-acceso: VLAN de voz, PoE (`show power inline`), modos de AP y el formato de las salidas de la tarea
- [ ] tabla-ruteo: valores de distancia administrativa, formato de `show ip route` y rutas `L`
- [ ] estaticas: `ip route` e `ipv6 route` (con salto link-local e interfaz), distancias por defecto, estática solo con interfaz (proxy ARP), IP SLA
- [ ] ospfv2: router ID automático (loopback más alto), costo con referencia de 100 Mbps, `ip ospf network point-to-point`, `passive-interface`, `show ip ospf neighbor` y `interface brief`; vecino trabado en ExStart con MTU distinto
- [ ] ospfv3: `ipv6 router ospf`, `ipv6 ospf 1 area 0`, router ID obligatorio sin IPv4
- [ ] fhrp: `standby` y `vrrp` (sintaxis según versión de IOS), `show standby brief`, tracking; formato de las salidas de la tarea
- [ ] ipv6-direcciones e ipv6-tipos: `ipv6 address ... eui-64`, `ipv6 address fe80::1 link-local`, `show ipv6 interface [brief]`
- [ ] icmpv6-ndp: `show ipv6 neighbors`, `debug ipv6 nd`
- [ ] slaac-dhcpv6: el lab completo; `ipv6 address autoconfig`/`dhcp`, `ipv6 nd other-config-flag`/`managed-config-flag`, `ipv6 dhcp pool`; si Packet Tracer arma el identificador con EUI-64 o al azar
- [ ] ipv6-seguridad: `ipv6 route` (link-local con interfaz, flotante), RA guard (`ipv6 nd raguard policy`, `device-role`, `attach-policy`), si Packet Tracer lo soporta; formato de las salidas de la tarea
- [ ] dhcp: `ip dhcp excluded-address`, `ip dhcp pool` (network, default-router, dns-server, lease), `ip helper-address`, `ip address dhcp`, `show ip dhcp binding` y `pool`
- [ ] dns: `ip name-server`, `ip domain-name`, `ip host`, `no ip domain-lookup`, `show hosts`
- [ ] ntp: `ntp server`, `ntp master`, `clock timezone`, `show ntp associations` y `status` (formato de la salida)
- [ ] snmp: `snmp-server community ... RO <acl>`, `location`, `host`, `enable traps`, `group ... v3 priv`, `user ... auth sha ... priv aes 128` (¿Packet Tracer tiene v3?)
- [ ] syslog: `logging host`, `logging trap`, `logging buffered`, `service timestamps log datetime msec localtime show-timezone`, `service sequence-numbers`, `logging source-interface`, `logging synchronous`; formato `%FAC-SEV-MNEMONIC`
- [ ] transferencia: `copy running-config tftp:` y `scp://`, `ip scp server enable`, `archive` con `path` y `write-memory`, `verify /md5`
- [ ] nat: el lab completo; `ip nat inside source list ... overload`, `static` (también con puerto), `pool`, `show ip nat translations` y `statistics`, los términos inside/outside local/global, que R1 responda ARP por la dirección de la estática; formato de las salidas de la tarea
- [ ] acl: rangos de números (1–99, 1300–1999, 100–199, 2000–2699), `access-list`, `ip access-list extended`, líneas numeradas, `remark`, `log`, `ip access-group`, `access-class`, `show access-lists`, `show ip interface`; que el tráfico del propio router no pase por las ACL de salida; operadores `eq/gt/lt/neq/range`
- [ ] seguridad-l2: el lab completo; port security (`maximum`, `sticky`, `violation` y su comportamiento, err-disabled, `errdisable recovery`), DHCP snooping (`trust`, `limit rate`, `no ip dhcp snooping information option`, `show ip dhcp snooping binding`), DAI (si Packet Tracer lo tiene), `storm-control`; que un servidor de Packet Tracer pueda hacer de DHCP falso
- [ ] aaa: `aaa new-model`, `tacacs server` / `radius server` (y la sintaxis vieja `-server host`), `aaa authentication login default group tacacs+ local`, `aaa authorization exec`, `aaa accounting commands 15`, `test aaa`
- [ ] qos: el lab completo (`ip access-list extended`, `class-map`, `match access-group name`, `policy-map`, `set ip dscp ef/default`, `service-policy input` en subinterfaces, `priority 128`, `fair-queue`, `service-policy output` en el serial, `bandwidth 512`, `show policy-map interface`); si el modo Simulation muestra el DSCP/TOS
- [ ] campus y alta-disponibilidad: `show etherchannel summary`, `show spanning-tree summary`, `show ip route summary`, `show switch`, `show redundancy`, `show stackwise-virtual`, `show bfd neighbors`, `bfd interval ... min_rx ... multiplier`, `bfd all-interfaces` (los de stack, SSO y StackWise Virtual no existen en Packet Tracer)
- [ ] integrador-n1: el lab completo (subinterfaces con `ip nat inside` y `ip access-group`, `passive-interface default`, `default-information originate`, pools con `dns-server`, `access-class` con ACL nombrada, `port-security violation restrict` y su contador), y que R2 muestre la ruta por defecto como `O*E2`
- [ ] ipsec: `show crypto ikev2 sa`, `show crypto ipsec sa`, `show crypto session`; la sintaxis de ACL de la tarea (`permit esp`, `established`, `echo-reply`, `unreachable`)

## A verificar sin Packet Tracer (sin fuente en la carpeta)
- [ ] banco-de-trabajo: sintaxis de `ip netns` / `ip -n` (comprobar con `man ip-netns`)
- [ ] medios: dúplex desparejo (colisiones tardías y CRC), `ip -s link`, `ethtool`
- [ ] virtualizacion: hipervisores de tipo 1 y tipo 2
- [ ] ipv4-direcciones: `ip -4 addr`, `ip route`, `ipconfig`
- [ ] subnetting: `ipcalc` (la salida cambia según la distribución)
- [ ] especiales: `ipconfig /all` ("Autoconfiguration IPv4 Address") y el uso de 100.64.0.0/10 para CGNAT (RFC 6598, no está en la carpeta)
- [ ] cabecera-ipv4: opciones de `ping` (`-s`, `-M do`, Windows `-f -l`), valores iniciales de TTL por sistema y comportamiento del campo de identificación
- [ ] icmp: opciones de `ping`/`traceroute`/`tracert` y la mirada SOC (barridos, túneles ICMP, redirects)
- [ ] diag-cliente: tabla de comandos por sistema (Windows, macOS, Linux)
- [ ] ethernet: `ip link`, `getmac /v`, `tcpdump -e`
- [ ] switch-aprende: `bridge fdb show`
- [ ] vlan: ataques de salto de VLAN (DTP y doble etiqueta)
- [ ] stp: escala de costos de Cisco (4 para 1 Gbps, el que aparece en stp.pcap)
- [ ] cdp-lldp: funcionamiento general (intervalos, que no se reenvían, que vienen prendidos) y ataques de suplantación
- [ ] puertos-acceso: riesgos de la VLAN de voz y del IoT
- [ ] tabla-ruteo y estaticas: `ip route get`, `ip route add ... metric`
- [ ] dv-ls y ospfv2: inyección de rutas y vecinos falsos
- [ ] ospfv2: la interpretación del cambio de router ID en ospf.cap
- [ ] ospfv3: familias de direcciones (IPv4 sobre OSPFv3) y la práctica de no usar IPsec
- [ ] fhrp: HSRPv2 (224.0.0.102, FF02::66, UDP 2029, MAC 00:00:0c:9f:fX:XX), GLBP y VRRPv2 (la captura es v2 y la RFC de la carpeta es la v3)
- [ ] ipv6-direcciones: reglas de RFC 5952 (comprimir la racha más larga, la primera si empatan, minúsculas); reconocimiento en IPv6
- [ ] ipv6-tipos: 2001:db8::/32 de documentación (RFC 3849), fd00::/8 (RFC 4193), identificadores al azar por defecto (RFC 8981, 7217), MAC multicast 33:33 (RFC 2464)
- [ ] cabecera-ipv6: números 50 y 51 de ESP y AH, el agujero negro de PMTU, evasión con extensiones y fragmentos, el túnel deducido por el MSS 1220
- [ ] icmpv6-ndp: ataques a NDP (NA falso, negación de DAD), filtrado de ICMPv6 (RFC 4890)
- [ ] slaac-dhcpv6: DHCPv6 sin opción de router por defecto, DNS en el RA (RFC 8106), correlacionar cachés de vecinos con tablas MAC
- [ ] ipv6-seguridad: IPv6 activo y preferido por defecto en los sistemas, RA con lifetime 0 como ataque, RA guard (RFC 6105), DHCPv6 guard, uso real de SEND
- [ ] Comandos de Linux y Windows de la unidad 4 (`ip -6`, `ping -6`, `netsh ... neighbors`, `ipconfig`)
- [ ] dhcp: `ipconfig /release` y `/renew`, `ip -4 addr` (dynamic, valid_lft), `dhclient`
- [ ] dns: opciones de `nslookup`, `dig` (+trace, -x), `resolvectl`, `ipconfig /displaydns`; túneles y DGA por DNS, puertos de origen al azar
- [ ] ntp: `timedatectl`, `chronyc sources`, `w32tm`; amplificación con NTP
- [ ] snmp: nombres de los OID de la captura (IF-MIB, HOST-RESOURCES-MIB), puertos 161 y 162 (RFC 3417), communities (RFC 3584), `snmpget` y `snmpwalk`
- [ ] syslog: UDP 514 (RFC 5426), formato BSD (RFC 3164), `%SYS-5-CONFIG_I`, `logger`, `journalctl -p`
- [ ] transferencia: toda la lección (RFC 1350, 959 y 4251 a 4254 no están): puertos, modo activo y pasivo, bloques de TFTP; comandos `scp`, `sftp`, `sha256sum`
- [ ] nat: registros de NAT para investigar y CGNAT
- [ ] firewall: NAT como función de ruteo y los tipos de firewall están en NIST; el uso de “next generation” y UTM, y las prácticas de "Mirada SOC"
- [ ] seguridad-l2: inundación de MAC; mensajes de syslog de port security y DHCP snooping
- [ ] aaa: puerto 1813 de accounting (RFC 2866), 802.1X / Wi-Fi / VPN como usos de RADIUS, prácticas de "Mirada SOC"
- [ ] ipsec: VPN SSL/TLS de acceso remoto; `swanctl`, `tcpdump` con `ip proto 50`; prácticas de "Mirada SOC"
- [ ] wireshark: puertos espejo (SPAN) y taps; opciones de `tshark` (-D, -i, -f, -w, -r, -Y, -T fields) y de `tcpdump`; permisos de captura
- [ ] udp: `nc -u`, `ss -uln`, `netstat -an -p udp`, `traceroute` (sondas UDP, rango de puertos); amplificación y escaneos de UDP
- [ ] tcp: `ss -tan`/`-tlnp`, `tcpdump -S`, `tshark -z conv,tcp`; window scale (RFC 7323); firmas de escaneo, inundación de SYN, TTL de un RST
- [ ] conversaciones: `tshark -z follow`, `-z endpoints`, `--export-objects`, `sha256sum`
- [ ] nsm: configuración de un puerto espejo; opciones de `tshark` y `capinfos` (ya en U7)
- [ ] suricata: `suricata -r/-S/-l/-T` y `jq` sobre eve.json contra un Suricata instalado; que las dos reglas propias carguen (`http.uri; content:"../"` y `dns.query; content:...; nocase`)
- [ ] tls-dns-cifrado: `openssl s_client -tls1_3 -servername`, `dig +tls` (desde qué versión); prácticas de "Mirada SOC" (JA3 como indicador, política de resolvedores, intercepción de TLS)
- [ ] incidentes: `date -u -d @`, `jq -s 'sort_by(.ts)'`, `sha256sum`
- [ ] sistemas-autonomos: communities para marcar el tipo de vecino (RFC 1997), `whois` a un IRR, `traceroute -A`, ASN de documentación (RFC 5398); fugas de rutas, firewall con estado y caminos asimétricos, fuentes de IP a AS
- [ ] sesiones-bgp: comandos de FRR/IOS (`show ip bgp summary`, `neighbors`, `network`)
- [ ] mejor-ruta: pasos propios de fabricantes (weight de Cisco, comparar MED entre AS); `route-map`, `set local-preference`, `set as-path prepend`
- [ ] politicas: sintaxis de `prefix-list`, `ttl-security`, `password`, `maximum-prefix`; incidentes conocidos de Internet
- [ ] rpki: práctica de descartar Invalid y proporción de rutas con ROA; RFC 6480/6482/8210; BGPsec y ASPA; comandos `show rpki` de FRR, validadores; monitoreo de prefijos y portales de los RIR
- [ ] flowspec: RFC 5575 y su reemplazo RFC 8955 (no están; la lista de componentes y acciones sale del Day One de 2015); campo de Wireshark `bgp.update.path_attribute.mp_reach_nlri.safi` sin traza; sintaxis de FlowSpec en FRR/IOS
- [ ] gre: RFC 2784 (opciones de la cabecera); keepalive de GRE de Cisco; GRE como indicador de exfiltración y su decodificación en Zeek/Suricata
- [ ] mpls: RFC 3032 (campos de la cabecera) y 5462 (TC); copia de precedencia IP a EXP; comandos de FRR, Linux (`ip -f mpls`) e IOS; filtro BPF `mpls`
- [ ] ldp: RFC 5036 (puerto 646, 224.0.0.2, quién abre la sesión); comandos de FRR e IOS
- [ ] vrf-lite: sintaxis IOS (`vrf definition`, `vrf forwarding` borra la IP) y de Linux (`ip link add ... type vrf`, `ip vrf exec`)
- [ ] l3vpn: comandos de FRR e IOS (`rd`, `route-target both`, `show bgp vpnv4 unicast all`)
- [ ] wlan: canales 1, 6 y 11 en 2,4 GHz; nombres Wi-Fi 4/5/6; `nmcli dev wifi list`, `iw dev wlan0 link`; que con 802.1X el diálogo EAP aparezca entre la asociación y el EAPOL
- [ ] qos: EF = 46 (RFC 3246), AFxy = 8x + 2y (RFC 2597) y la tabla de clases de RFC 4594 (también la del juego y la tarea: SIP en CS3/AF31, datos AF21, backup AF11); `ping -Q 0xb8`, el filtro `ip[1] & 0xfc == 0xb8`; ~90 kbit/s por llamada G.711 (sale de la captura con PPPoE y VLAN)
- [ ] alta-disponibilidad: BFD (RFC 5880, 5881: puertos 3784/3785, estados, eco); prácticas de WAN redundante; mensajes de syslog de cambio de SSO/BFD/FHRP
- [ ] zero-trust: que JWT/HS256 sea "firmado y no cifrado" (RFC 7519 no está; sale del código del lab)
- [ ] troubleshooting: `show logging` y los `show ip ospf` de FRR (los de IOS están en la lista de Packet Tracer)
- [ ] cidr: el comando de Linux de la sección de comandos (`man ip-route`)
- [ ] gestion: nube e infraestructura como código (solo el nombre en el temario)
- [ ] ansible: conceptos generales (inventario INI, `hosts`, `gather_facts`, `--check --diff`, `ansible-doc`, `ansible-galaxy`, Vault) y la instalación con pip; que el `result[0] contains FULL` del juego sea la sintaxis de `wait_for`
- [ ] playbooks: `raw`, `debug`, `copy`, `assert`, `register`, `changed_when`, `when`, `failed_when`, `delegate_to`, `lookup('pipe', ...)`
- [ ] ia-operaciones: toda la lección salvo NIST §5.7 (el temario solo nombra los temas)
- [ ] troubleshooting (tarea): `backup_options` con `dir_path` por grupo, `diff_against: startup` como control de "está guardada", `ignore_errors` en el `assert`
- [ ] vxlan-evpn: RFC 8365 (EVPN sobre VXLAN) y Geneve; comandos de VXLAN en Linux y EVPN en FRR; VXLAN dentro de IPsec o MACsec; en la tarea, que las rutas importadas en una VRF no se reexporten con el RT de esa VRF
- [ ] captura-grande: `capinfos`, `editcap -A/-B`, `mergecap`, `tshark -z io,phs` e `io,stat`; prácticas de "Mirada SOC" (hipótesis, cadena de custodia)

## Decisiones y notas
- Los juegos propuestos se mantienen; en U0 se agregan dos (no estaban en la lista) y U2 queda con tres porque el pedido trae tres.
- La tarea de cada unidad va en su última lección (lo comprueba un test). La portada "Empezar" apunta a la primera lección del temario, ahora `banco-de-trabajo`.
- U0 no tiene RFC propia: la sección final se llama "Para leer más"; `virtualizacion` usa la RFC 7348.
- La contraseña de la sesión Telnet de The Ultimate PCAP se muestra recortada (`L35j…`).
- Las tareas de la unidad 8 usan logs inventados "estilo Zeek/Suricata": no se copian ejemplos de la documentación de Suricata (CC BY-NC).
- U1: "Subnetting contrarreloj" pasó a "Subnetting a mano" porque el marco no tiene reloj (la racha hace de presión); si se quiere reloj, agregarlo al marco para todos los juegos. "Armá la cabecera" pasó a "Leé la cabecera": ubicar valores sobre el hex sin arrastrar.
- U1 tiene dos labs (como U0): Packet Tracer en `subnetting` y namespaces en `cabecera-ipv4`, porque un lab tiene un solo tipo de aviso "a verificar".
- `subnetting` y `diag-cliente` no tienen RFC en la carpeta: su sección final es "Para leer más". `cidr` no tiene captura (el plan no le asignaba una).
- Los rangos de cada subred de arp-storm.pcap (lección `subnetting`) salen de tshark agrupando IP buscadas por IP de emisor; los saltos del traceroute de `icmp`, de tshark sobre la traza de Kurose (solo campos, la traza se enlaza).
- U2: el orden de la unidad es ethernet, switch-aprende, arp, vlan, inter-vlan, stp, etherchannel, cdp-lldp, puertos-acceso. Ninguna lección de U2 tiene RFC: la sección final es "Para leer más" (802.1D, 802.1Q, 802.1AX y 802.1AB son de la IEEE y no están en la carpeta).
- U2: etherchannel, puertos-acceso y la parte Cisco de vlan, stp y cdp-lldp no tienen fuente conceptual en la carpeta (solo el temario CCNA): van con aviso "a verificar" general. Si se suma una fuente (por ejemplo, un libro abierto de switching), revisar esas lecciones primero.
- U4: el orden de la unidad es ipv6-direcciones, ipv6-tipos, cabecera-ipv6, icmpv6-ndp, slaac-dhcpv6, ipv6-seguridad. Captura: v6.pcap (6bone, prefijos 3ffe::): EUI-64 de la PC y el router, SYN del paquete 16 en hexadecimal, MSS 1440/1220, NUD unicast, NS a la solicited-node (paquete 138), traceroute6 (86 a 113), RS y RA (131 y 132).
- U4: CNP3 tiene dos errores en protocols_ipv6.md (DHCPv6 en el puerto 67 y RS a FF01::2); se usaron RFC 8415 y la captura, y la lección slaac-dhcpv6 lo avisa.
- U4: RA guard y sus comandos no tienen fuente: la lección ipv6-seguridad explica la idea (roles host y router por puerto) con aviso "a verificar".
- U3: el orden de la unidad es tabla-ruteo, estaticas, dv-ls, ospfv2, ospfv3, fhrp. Captura de ospfv2: ospf.cap. Capturas de ospfv3 y fhrp: The Ultimate PCAP (Weber), que trae OSPFv3, HSRPv1 y v2, VRRPv2 y GLBP; se descomprime en el scratchpad para analizarla, nunca dentro del repo.
- U3: datos de captura verificados con tshark: en ospf.cap, router ID .3 en la IP .2, DR/BDR por IP y vecinos por router ID, LS Update a 224.0.0.6 desde el no-DR y seis externos tipo 2; en Ultimate, cambio de activo HSRP a los 10 s del último Hello (holdtime) y de master VRRP a los 3,61 s (3 × 1 + 156/256), y el router OSPFv3 172.16.1.6 con hop limit 64.
- U3: el juego "Camino OSPF por costo" quedó en `dv-ls` (donde se explica Dijkstra) y no en `ospfv2`, que ya tiene el lab. La distancia administrativa no tiene fuente (RFC 1812 la deja en "Vendor Policy"): por eso el juego de longest prefix match no la usa.
- U2: los datos de captura salen de tshark sobre stp.pcap, vlan.cap.gz, cdp.pcap y lldp.minimal.pcap (conteos por VLAN, router .254 en nueve VLAN, ping entre VLAN 6 y 32 con TTL 63 y vuelta asimétrica, BPDU con 0x8064, TLV de LLDP duplicados).
- Juegos de opción múltiple o de texto con el mismo marco; si un juego necesita arrastrar y soltar, agregarlo al marco con alternativa por teclado.
- U5: el orden de la unidad es dhcp, dns, ntp, snmp, syslog, transferencia, nat. `nat` va última (el plan la tenía tercera) para que la tarea, que es de DHCP y NAT, quede en su lección y siga valiendo "la tarea va en la última lección". La tarea usa además syslog y NTP, que ya se vieron.
- U5: dos labs (como U1): `dnsmasq` en namespaces en `dhcp` (aviso sin fuente) y DHCP + NAT en Packet Tracer en `nat` (aviso de IOS). `dns` no tiene lab propio: el de `dhcp` termina con consultas a `dnsmasq`.
- U5: datos de captura con tshark: dhcp.pcap (bandera B apagada, xid distinto entre Discover y Request, router y DNS pedidos y no dados, T1/T2 = 50/87,5 %); dns.cap (TTL 86400 → 86340 con 60 s y 0,4 ms, CNAME sin AAAA con RCODE 0, NXDOMAIN, SRV de un dominio .local a un DNS externo); The Ultimate PCAP: relay 36937–36946 (giaddr 192.168.69.1, hops 1, 67→67), NAK 3416–3418, NTP 5080–5081 (estrato 1, DCF77, T2 anterior a T1), SNMP 4073/21546/32597/36955–36957, syslog 2248–3787 y 5239 (PRI 189/187/190, un segundo de desfase constante con la captura), TFTP 5928–5951, FTP 22955–23035, SSH 5211–5213; trazas NAT de Kurose (puerto 53924 conservado, TTL 64 → 63).
- U5: communities de SNMP y contraseñas de FTP se muestran recortadas, como la de Telnet en U0. El contenido del respaldo TFTP no se muestra.
- U5: el juego DNS usa las zonas del ejemplo de Systems Approach (edu, princeton.edu, cs.princeton.edu, com) y zonas inventadas con direcciones de documentación (ar, com.ar, tienda.com.ar, ejemplo.com). El modelo del DORA se comprueba en los tests contra dhcp.pcap y el relay de The Ultimate PCAP.
- U6: el orden de la unidad es firewall, acl, seguridad-l2, aaa, ipsec (el plan arrancaba con `firewall`; `ipsec` va última y lleva la tarea, que mezcla ACL, VPN y la política de firewall). Las ACL y las funciones de switch no tienen fuente conceptual (solo el temario CCNA): aviso "a verificar" general; el orden de revisión y el deny por defecto se apoyan en NIST 800-41r1.
- U6: el lab de VyOS no se copia: se clona `containerlab-free-labs` (MIT) y los pasos son propios. Va con `sudo` y aviso sin fuente. El lab de Packet Tracer junta ACL extendida, VTY con SSH y la seguridad de capa 2 en una sola topología.
- U6: datos de captura con tshark sobre The Ultimate PCAP: NetScreen 11831 (Permit, sent=136 rcvd=0, AGE OUT); ACL vty-access 5239; DORA por relay con NAK 49164–49179; RADIUS 36871–36876 (bob en claro, contraseña oculta, NAS-IP 127.0.0.1; también por IPv6 en 36865); TACACS+ 36799–36860 (tres autenticaciones START/REPLY/CONTINUE/REPLY en conexiones separadas, autorización, dos accounting, flags 0x00); IKEv2 6596–6606 (INIT sin respuesta 32 s antes, SPI 0x3d713155 y 0xf918698d); NAT-T 47142–47148 (100.93.7.250, pasa a 4500 desde IKE_AUTH).
- U6: RFC 2131 §7 sí trae el servidor DHCP falso y el agotamiento del pool: se corrigió el aviso "sin fuente" de `dhcp` (U5).
- NIST 800-41r1 escribe "ICMP code 3" y "code 8" donde son tipos: la lección `firewall` lo aclara.
- U7: el orden es wireshark, udp, tcp, conversaciones, captura-grande. La tarea va en `captura-grande` y usa la traza http-wireshark-trace4-1 de Kurose (enlace al zip; no se redistribuye), no The Ultimate PCAP, porque una tarea de "qué pasó" necesita un tiempo continuo y la Ultimate es una unión de capturas.
- U7: un solo lab (namespaces en `tcp`); `wireshark` y `conversaciones` usan capturas ya hechas y comandos de tshark en lugar de lab propio.
- U7: datos con tshark: http.cap (DNS 13/17 con UDP 55 y 154; dos conexiones, la segunda sin handshake; objetos 27 y 38; retransmisión espuria 36 y ACK duplicado 37; Keep-Alive timeout=15 y cierre a medias 40–43); 200722_tcp_anon (hello, RFC 2549 de 9519 bytes y "b", "y", "e"; cierres de 3 y 4 segmentos); tcp-wireshark-trace1-1 (ISN 4236649187 y 1068969752, MSS 1460, WS 64/128, ventana 2058 × 64, sin retransmisiones); Ultimate 35615–35641 (traceroute UDP, TTL 12, Port Unreachable); http-wireshark-trace4-1 para la tarea. `captura-grande` usa solo la ficha de la Ultimate.
- U8: el orden es nsm, zeek, suricata, tls-dns-cifrado, incidentes. La tarea va en `incidentes`. El juego de triage va en `suricata` (después de ver Zeek y Suricata). `nsm` e `incidentes` no tienen captura propia: `nsm` usa la traza TLS de Kurose como ejemplo de transacciones e `incidentes` se apoya en los logs de la tarea.
- U8: datos con tshark sobre tls-wireshark-trace1 (Kurose): 1068 paquetes en 6,5 s; 21 conversaciones TCP y 8 QUIC; 12 TLS 1.2 y 6 TLS 1.3 por TCP, 8 TLS 1.3 por QUIC; cics: Client Hello 28, Server Hello 32 (0xc02f), certificado 37 (www.cs.umass.edu con SAN www.cics.umass.edu, InCommon → USERTrust); Mozilla: Client Hello 96, Server Hello 103 (0x0303 + supported_versions 0x0304, 0x1301, CCS de compatibilidad); 53 consultas DNS, 28 a sophosxl.net con nombres en ROT13 (jjj.pvpf.hznff.rqh = www.cics.umass.edu) y IP al revés. Lo que diría Zeek se dedujo de eso, sin correrlo.
- U8: los logs del juego y de la tarea son inventados, con direcciones de documentación (RFC 5737), y el dominio del antivirus es ficticio (rep.antivirus-ejemplo.net) con la misma idea del ROT13 de Sophos. Las reglas de Suricata de la lección son propias (la documentación es CC BY-NC).
- U8: el juego usa `pre.log` con `white-space: pre-wrap` (en `styles/ruteando.css`) para que las líneas JSON se lean a 390 px sin scroll lateral.
- U7: el juego "¿Qué protocolo es?" usa 24 líneas de las fichas (wiki de Wireshark y trazas de Kurose) verificadas con tshark; el de TCP se comprueba en los tests contra la traza de Kurose y 200722_tcp_anon.
- U9: el orden es sistemas-autonomos, sesiones-bgp, mejor-ruta, politicas, rpki, flowspec. La tarea (AS multihomed) va en `flowspec` porque el test exige la tarea en la última lección de la unidad, y así puede sumar el plan ante DDoS a la política de anuncios, filtros y ROA.
- U9: el lab es `bgp-ebgp-basics` (containerlab-free-labs, MIT) y no bgplab, que pide netlab; bgplab queda recomendado. La guía del lab original dice en un ejercicio que r4 ve 192.168.1.0/24 "por AS 300, AS 200, AS 100", lo que contradice la regla de lazos: la solución del lab lo aclara.
- U9: el juego sigue solo RFC 4271 §9.1.2 (sin weight ni opciones de fabricante). Con MED de AS distintos se aplica la regla de la RFC (solo dentro del mismo AS vecino), y una ruta sin MED cuenta como 0. Números de AS 64496–64511 y prefijos de RFC 5737.
- U9: datos de bgp.pcap con tshark: OPEN de 192.168.0.15 y .33 en el AS 65033 (iBGP), Hold Time 180, sin capacidades; paquete 16: 172.16.0.0/16 INCOMPLETE y 192.168.4.0/22 IGP con AS_PATH {500,500} 65211, NEXT_HOP .15, LOCAL_PREF 100, communities 65215:1, 790:4, 340:250; paquete 17: 10.0.0.0/8 EGP, AS_PATH vacío, MED 0. Los campos de tshark son `bgp.update.path_attribute.*`.
- U10: el orden es gre, mpls, ldp, vrf-lite, l3vpn, vxlan-evpn (GRE primero: es el túnel más simple, como pide el índice). La tarea va en `vxlan-evpn` porque el test exige la tarea en la última lección; así puede comparar las tres formas de separar clientes. El juego va en `ldp` porque sus tablas son anuncios de LDP.
- U10: dos labs. GRE con namespaces no necesita imágenes; la VPN usa netlab (`MPLS/vpn-simple`, MIT) con `-d frr` porque el archivo pide Arista EOS. Los hosts de vpn-simple no repiten direcciones: el mismo direccionamiento se trabaja en la tarea.
- U10: datos con tshark. mpls-basic: etiqueta 29 de 10.1.2.1 a 10.34.0.1, EXP 0 (ping) y 6 (telnet con DSCP 48), TTL 255 copiado, respuestas sin etiqueta (PHP), RSVP PATH con TTL 254. Ultimate: GRE 20741–20752 (172.16.23.2 ↔ 192.168.47.1, ping de 172.23.11.56 a 192.168.42.11, IP exterior de 84 bytes, keepalive tipo 0x0000); LDP 5–8 (Hello UDP 646, TTL 1) y 960–986 (TCP 646 abierta por .102, Initialization con keepalive 180, Label Mapping con 3 para lo propio y 16–19 para lo demás; cada paquete aparece dos veces); VXLAN 34505–34588 (VNI 7, 148 = 98 + 50, puerto 4789 como origen en la ida). Las etiquetas MPLS de la Ultimate son L2TPv3 sobre MPLS y no se usaron.
- U12: el lab usa `ansible.builtin.raw` y no una colección de FRR: la imagen frr-ssh no trae Python y en la carpeta no hay documentación de módulos FRR. Así el lab también enseña por qué `changed_when` y `when` hacen falta, y la tarea (equipos IOS) usa los módulos de `cisco.ios` de la lección `ansible`.
- U12: el juego aplica los estados como en los ejemplos de `ios_vlans`: `replaced` y `overridden` devuelven lo no escrito al valor por defecto (nombre VLANxxxx, MTU 1500); el nivel difícil solo arma casos donde un único estado da ese resultado. La tarea va en `troubleshooting` porque el test la exige en la última lección; une los respaldos con la línea de base del método.
- U13 (fase 14): los integradores van como lecciones de una unidad 13 para reusar el motor (lab, quiz, progreso, índice) en vez de una sección aparte. El test del temario ahora espera 14 unidades.
- U13: los desafíos usan capturas de la wiki (enlazadas) porque las capturas propias del TODO de arriba no existen todavía; la tarea de la unidad le pide al estudiante generarlas, y el integrador N2 usa la misma red base (con `nmap -p 1-1024,8080` para que haya un puerto abierto, cosa que el comando del TODO no tiene). Respuestas con tshark: dhcp yiaddr 192.168.0.10, lease 3600; dns netbsd 204.152.190.12, notginh rcode 3; cdp "cisco 1601"; http /download.html; stp raíz 00:1c:0e:87:78:00, costo 4; ipv4frags offset 122 × 8 = 976, ICMP 976 + 432 = 1408; arp-storm 69.76.222.157 (10 peticiones); vlan 32 (221 tramas); bgp AS 65033 y hold 180; mpls etiqueta 29; ospf DR 192.168.170.8.
- U13: el costo STP 4 del desafío depende de la escala de Cisco, que ya figura como sin fuente en la lección `stp`.
