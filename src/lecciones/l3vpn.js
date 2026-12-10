// Unidad 10, lección 5. RFC 4364 (§1.2 CE y PE, §1.5 routers P sin información de VPN, §4.1 VPN-IPv4 y RD, §4.3.1 route
// target de exportación e importación, §5 reenvío con etiqueta VPN y de túnel, §13.1 seguridad del plano de datos)
// resumida. Day One: MPLS Up and Running (cap. 4) y MPLS for Enterprise Engineers (cap. 3): RD, RT, etiqueta VPN, PE-CE
// con BGP u OSPF; solo resumidos. Adaptado de Peterson y Davie (§4.4.3; CC BY 4.0). Lab sobre netlab-examples
// MPLS/vpn-simple (MIT): pasos propios.
export const l3vpn = {
  id: 'l3vpn',
  unidad: 10,
  title: 'VPN de capa 3 con BGP y MPLS',
  keywords: 'l3vpn vpn de capa 3 bgp mpls rfc 4364 ce pe p vrf route distinguisher rd route target rt exportar importar vpnv4 vpn-ipv4 mp-bgp multiprotocolo etiqueta vpn etiqueta de transporte pila de dos etiquetas hub and spoke extranet netlab frr',
  tldr: 'Una VPN de capa 3 le da a cada cliente la ilusión de una red IP propia sobre el backbone compartido de un proveedor. Cada PE tiene una VRF por cliente; los PE se pasan las rutas por BGP con un RD que las hace únicas (aunque dos clientes usen las mismas direcciones) y route targets que dicen en qué VRF importarlas. Los paquetes cruzan con dos etiquetas: la de transporte lleva al PE de salida, la VPN dice en qué VRF buscar. Los routers del núcleo no saben nada de los clientes.',
  goals: [
    'Nombrar los roles CE, PE y P y qué sabe cada uno.',
    'Distinguir route distinguisher y route target.',
    'Explicar las dos etiquetas de un paquete de VPN y quién pone y saca cada una.',
    'Levantar una VPN de capa 3 con FRR y comprobar el aislamiento entre clientes.',
  ],
  body: `
<h2>El problema</h2>
<p>Con VRF-lite, cada cliente necesita su subinterfaz y su protocolo de ruteo en cada enlace de cada router. Un proveedor con cien clientes y cincuenta routers no puede. Quiere que solo los routers del borde conozcan a los clientes, que el núcleo no cambie cuando llega uno nuevo, y que dos empresas con <code>10.0.0.0/24</code> sigan separadas aunque sus paquetes viajen por los mismos cables.</p>

<h2>Cómo funciona</h2>
<h3>Los roles</h3>
<ul>
  <li><strong>CE</strong> (<em>Customer Edge</em>): el router del cliente. No sabe nada de MPLS; habla con el PE por BGP, OSPF o rutas estáticas.</li>
  <li><strong>PE</strong> (<em>Provider Edge</em>): el router del proveedor que atiende al cliente. Tiene una <strong>VRF por cliente</strong> (la de la lección anterior).</li>
  <li><strong>P</strong>: los routers del núcleo. RFC 4364 (§1.5) lo exige: no tienen <em>ninguna</em> información por VPN. Solo conocen los loopback de los PE y las etiquetas de LDP para llegar a ellos.</li>
</ul>

<h3>Route distinguisher: rutas únicas</h3>
<p>Los PE se pasan las rutas de los clientes por <strong>BGP multiprotocolo</strong> (sesiones iBGP entre PE, o con route reflectors). Pero si el cliente A y el B anuncian los dos <code>10.0.0.0/24</code>, BGP vería el mismo prefijo dos veces y elegiría uno. Solución: antes de anunciar, el PE le antepone a cada ruta un <strong>RD</strong> (<em>Route Distinguisher</em>) de 8 bytes. Queda una dirección <strong>VPN-IPv4</strong> de 12 bytes:</p>
<pre>RD 65000:1  +  10.0.0.0/24   →   65000:1:10.0.0.0/24   (cliente A)
RD 65000:2  +  10.0.0.0/24   →   65000:2:10.0.0.0/24   (cliente B)</pre>
<p>Para BGP son prefijos distintos. RFC 4364 (§4.1) insiste en que el RD <strong>es solo un número</strong>: no dice de qué cliente es la ruta ni adónde tiene que ir. Sirve únicamente para que no choquen.</p>

<h3>Route target: adónde va cada ruta</h3>
<p>Eso lo dice el <strong>RT</strong> (<em>Route Target</em>), una community extendida de BGP pegada a la ruta (§4.3.1). Cada VRF tiene RT de <strong>exportación</strong> (los que pega a las rutas que anuncia) y de <strong>importación</strong> (los que acepta). Una ruta entra en una VRF si trae alguno de sus RT de importación.</p>
<ul>
  <li>Caso simple: todas las VRF del cliente A exportan e importan <code>65000:100</code>. Todos sus sitios se ven.</li>
  <li><strong>Hub and spoke</strong>: las sucursales exportan “spoke” e importan “hub”; la central al revés. Las sucursales solo se hablan a través de la central (donde está el firewall).</li>
  <li><strong>Extranet</strong>: un servidor compartido exporta un RT que importan dos clientes. Es el route leaking de la lección anterior, hecho con RT.</li>
</ul>

<h3>Dos etiquetas</h3>
<p>Al anunciar una ruta, el PE de salida le asigna también una <strong>etiqueta VPN</strong>: “si me mandás un paquete con esta etiqueta, buscalo en la VRF del cliente A”. Cuando el PE de entrada recibe un paquete del CE (RFC 4364 §5):</p>
<ol>
  <li>Busca el destino en la VRF del cliente (según la interfaz por la que entró).</li>
  <li>Le pone la etiqueta VPN que anunció el PE de salida.</li>
  <li>Encima, la <strong>etiqueta de transporte</strong> que LDP le dio para llegar al loopback del PE de salida.</li>
</ol>
<p>Los P solo hacen swap de la etiqueta de arriba. El penúltimo hace PHP y al PE de salida le llega solo la etiqueta VPN: la saca, busca en esa VRF y entrega al CE. Si los dos PE están conectados directamente, RFC 4364 lo dice explícito: el paquete viaja con la etiqueta VPN sola. Peterson y Davie lo resumen: MPLS hace de túnel y la pila de etiquetas permite que un solo túnel lleve a muchos clientes.</p>

<h2>La captura</h2>
<p>No hay una captura de VPN de capa 3 en la carpeta: la vas a hacer en el lab. Lo que tenés que encontrar en el enlace entre PE: EtherType <code>0x8847</code>, una etiqueta (o dos, si hay un P en el medio) con el bit S en 1 en la de abajo, y debajo un paquete IP del cliente con direcciones que el núcleo no conoce. Compará con <code>mpls-basic.cap</code>, donde la única etiqueta era de transporte.</p>

<h2>Comandos</h2>
<pre><span class="c"># FRR</span>
pe1# show vrf                          <span class="c">las VRF del router</span>
pe1# show ip route vrf red             <span class="c">la tabla de un cliente</span>
pe1# show bgp ipv4 vpn                 <span class="c">las rutas VPN-IPv4, agrupadas por RD</span>
pe1# show bgp ipv4 vpn 10.0.0.0/24     <span class="c">detalle: RT, etiqueta VPN, siguiente salto</span>
pe1# show mpls table
<span class="c"># IOS</span>
R1(config)# vrf definition A
R1(config-vrf)# rd 65000:1
R1(config-vrf)# route-target both 65000:100
R1# show bgp vpnv4 unicast all
R1# show ip route vrf A</pre>
<div class="note verificar sin-fuente"><p>Los comandos de FRR e IOS para VPN de capa 3 no tienen fuente en la carpeta (los libros usan Junos). Los de FRR se prueban en el lab.</p></div>
<!--lab-->

<h2>Mirada SOC</h2>
<ul>
  <li><strong>El aislamiento depende de la configuración.</strong> Un RT de importación de más mete las rutas de otro cliente en tu VRF. RFC 4364 (§13.1) da las condiciones para que la separación valga: el núcleo no acepta paquetes etiquetados de enlaces no confiables (un CE no puede inyectar etiquetas) y no se aceptan rutas VPN de pares no confiables.</li>
  <li><strong>Separar no es cifrar.</strong> La VPN de capa 3 aísla direcciones y rutas, como un circuito de Frame Relay; dentro del backbone del proveedor el tráfico va en claro. Si el riesgo incluye al proveedor, se cifra encima (IPsec entre CE).</li>
  <li><strong>La misma IP en dos clientes.</strong> Para el SOC de un proveedor, una alerta sobre <code>10.0.0.5</code> sin RD o VRF no identifica a nadie.</li>
</ul>

<h2>RFC y repaso</h2>
<ul>
  <li><a href="https://www.rfc-editor.org/rfc/rfc4364" target="_blank" rel="noopener">RFC 4364</a>, BGP/MPLS IP VPNs: §1.2 y §1.5 (CE, PE y P), §4.1 (RD), §4.3.1 (RT), §5 (reenvío) y §13.1 (seguridad del plano de datos).</li>
  <li>Juniper, <em>Day One: MPLS Up and Running</em>, capítulo 4, y <em>Day One: MPLS for Enterprise Engineers</em>, capítulo 3 (PE-CE con BGP y con OSPF).</li>
  <li>Peterson y Davie, §4.4.3 “Virtual Private Networks and Tunnels”.</li>
</ul>
`,
  lab: {
    titulo: 'Una VPN de capa 3 con dos clientes en FRR (netlab)',
    herramienta: 'netlab + containerlab + FRR',
    sudo: true,
    verificar: 'sin-fuente',
    enunciado: `<p>Levantás la topología <strong>MPLS/vpn-simple</strong> de <code>netlab-examples</code> (licencia MIT; enlace en Fuentes): dos PE con LDP y BGP VPN, dos VRF (<em>red</em> y <em>blue</em>) y un host de cada cliente en cada PE. Comprobás qué sabe cada router, que los clientes no se ven y qué etiquetas cruzan el enlace entre PE.</p>
<p>Necesitás Linux con <code>sudo</code>, Docker, containerlab, netlab (<code>pip3 install networklab</code>) y los módulos de MPLS del kernel. El archivo de la topología usa Arista EOS por defecto: con <code>-d frr</code> los PE pasan a FRR.</p>`,
    topologia: `  h1 (red) ──┐                        ┌── h2 (red)
             pe1 ════ LDP + BGP VPN ════ pe2
  h3 (blue) ─┘     AS 65000, OSPF      └── h4 (blue)`,
    pasos: [
      { titulo: 'Levantar el lab', html: `<pre>git clone https://github.com/ipspace/netlab-examples
cd netlab-examples/MPLS/vpn-simple
cat topology.yml                       <span class="c">dos VRF, LDP y VPN en una docena de líneas</span>
sudo modprobe mpls_router mpls_iptunnel
netlab up -d frr -p clab</pre>
<p>netlab genera la configuración de los routers. Mirá la que armó para pe1 con <code>netlab config</code> o, una vez arriba, desde el router.</p>` },
      { titulo: 'Qué sabe cada uno', html: `<pre>netlab connect pe1
pe1# show vrf
pe1# show ip route vrf red
pe1# show ip route vrf blue
pe1# show ip route</pre>
<p>¿Qué hay en la tabla global (la de los P y los loopback) y qué en cada VRF? ¿Aparecen las redes de h2 en la VRF red de pe1? ¿Y en la global?</p>` },
      { titulo: 'El plano de control', html: `<pre>pe1# show mpls ldp neighbor
pe1# show bgp ipv4 vpn
pe1# show mpls table</pre>
<p>Buscá el RD de cada ruta, su etiqueta VPN y el siguiente salto BGP. ¿Qué etiqueta anunció pe2 para su loopback por LDP?</p>` },
      { titulo: 'Aislamiento', html: `<pre>netlab connect h1
h1$ ip addr                             <span class="c">anotá la dirección de h1</span>
h1$ ping -c 2 &lt;dirección de h2&gt;          <span class="c">mismo cliente</span>
h1$ ping -c 2 &lt;dirección de h4&gt;          <span class="c">el otro cliente</span></pre>
<p>Las direcciones de los hosts las asigna netlab: buscalas con <code>ip addr</code> en cada uno o con <code>netlab report</code>.</p>` },
      { titulo: 'Las etiquetas en el cable', html: `<pre>docker ps --format '{{.Names}}'          <span class="c">nombre del contenedor de pe1</span>
sudo ip netns exec &lt;contenedor-pe1&gt; tcpdump -ni &lt;interfaz hacia pe2&gt; -e mpls</pre>
<p>Mientras h1 le hace ping a h2: ¿cuántas etiquetas lleva cada paquete y cuál es? ¿Coincide con la etiqueta VPN que viste en <code>show bgp ipv4 vpn</code>? Al terminar: <code>netlab down</code>.</p>` },
    ],
    verificacion: `<pre>show ip route vrf red     <span class="c">la red de h2, aprendida por BGP desde pe2</span>
show ip route             <span class="c">sin las redes de los clientes: solo loopbacks y el enlace</span>
ping h1 → h2              <span class="c">anda</span>
ping h1 → h4              <span class="c">no anda: otra VRF</span>
tcpdump -e mpls           <span class="c">una sola etiqueta (la VPN), con S = 1</span></pre>`,
    solucion: `<p><strong>Paso 2.</strong> La tabla global de pe1 tiene los loopback de los PE y el enlace entre ellos (OSPF); ninguna red de clientes. La VRF red tiene la red local de h1 (conectada) y la de h2 (aprendida por BGP, con siguiente salto el loopback de pe2). La VRF blue, lo mismo con h3 y h4.</p>
<p><strong>Paso 3.</strong> Hay una sesión LDP con pe2. <code>show bgp ipv4 vpn</code> agrupa las rutas por RD: cada VRF tiene el suyo, así que aunque dos clientes usaran las mismas direcciones no chocarían. Cada ruta de pe2 trae una etiqueta VPN y el RT de su VRF. Para su loopback, pe2 anunció implicit null por LDP: es el último salto.</p>
<p><strong>Paso 4.</strong> h1 llega a h2 (misma VRF, mismo RT) y no llega a h4: en la VRF red no hay ninguna ruta hacia la red de h4.</p>
<p><strong>Paso 5.</strong> Los paquetes llevan <strong>una sola etiqueta</strong>, la VPN que anunció pe2, con S = 1. La de transporte no está porque pe1 es el penúltimo salto hacia pe2 y pe2 pidió PHP: es el caso que RFC 4364 §5 describe (siguiente salto BGP e IGP iguales, solo la etiqueta VPN). Con un P en el medio se verían dos.</p>`,
    jeremy: [{ curso: 'ENCOR', dia: 'mazo Anki 038', tema: 'VRF-lite' }],
  },
  quiz: [
    { q: '¿Qué saben los routers P de las VPN de los clientes?', o: ['Todas sus rutas', 'Nada: solo cómo llegar a los PE', 'Solo los RD', 'Solo los RT'], a: 1,
      e: 'RFC 4364 §1.5. Por eso el núcleo no cambia cuando llega un cliente nuevo.' },
    { q: '¿Para qué sirve el route distinguisher?', o: ['Para decidir en qué VRF importar la ruta', 'Para que dos rutas iguales de clientes distintos sean prefijos distintos en BGP', 'Para cifrar', 'Para elegir la mejor ruta'], a: 1,
      e: 'Es solo un número; adónde va la ruta lo dice el RT.' },
    { q: '¿Qué decide en qué VRF entra una ruta recibida?', o: ['El RD', 'Los route targets de importación de la VRF', 'El AS_PATH', 'La etiqueta de transporte'], a: 1,
      e: 'Export y import RT pueden ser distintos: hub and spoke, extranet.' },
    { q: 'Un paquete de VPN cruza P1 y P2. ¿Qué etiqueta tocan los P?', o: ['La VPN', 'Solo la de transporte, la de arriba', 'Las dos', 'Ninguna'], a: 1,
      e: 'La VPN viaja abajo hasta el PE de salida.' },
    { q: '¿Qué le dice la etiqueta VPN al PE de salida?', o: ['Por qué interfaz salir del núcleo', 'En qué VRF buscar el destino del paquete', 'El RD', 'El TTL'], a: 1,
      e: 'Así distingue al cliente A del B aunque usen las mismas direcciones.' },
    { q: 'Dos PE conectados directamente, con PHP. ¿Cuántas etiquetas lleva un paquete de VPN entre ellos?', o: ['Ninguna', 'Una: la VPN', 'Dos', 'Tres'], a: 1,
      e: 'RFC 4364 §5: siguiente salto BGP e IGP iguales.' },
    { q: 'Según RFC 4364 §13.1, ¿qué hace falta para que la separación entre clientes valga?', o: ['Cifrar todo', 'Que el núcleo no acepte paquetes etiquetados de enlaces no confiables y no acepte rutas VPN de pares no confiables', 'Usar IPv6', 'Un firewall por cliente'], a: 1,
      e: 'Si un CE pudiera mandar etiquetas, podría meter paquetes en otra VRF.' },
  ],
  sources: [
    { title: 'RFC 4364, BGP/MPLS IP Virtual Private Networks (VPNs)', ref: '30-rfc/rfc4364.txt', url: 'https://www.rfc-editor.org/rfc/rfc4364',
      points: ['§1.2 y §1.5: CE, PE y P; los P sin información por VPN. §4.1: VPN-IPv4 de 12 bytes, RD de 8. §4.3.1: RT de exportación e importación.', '§5: etiqueta VPN, etiqueta de túnel, solo la VPN si el siguiente salto BGP e IGP coinciden con PHP. §13.1: condiciones de seguridad del plano de datos.'] },
    { title: 'N. Kanoi, Day One: MPLS Up and Running with Junos (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-mpls-up-and-running.md', url: 'https://www.juniper.net/dayone',
      points: ['Capítulo 4: RD, RT, importar y exportar, etiqueta VPN y PHP en una L3VPN. Solo resumido.'] },
    { title: 'D. O’Connor, Day One: MPLS for Enterprise Engineers (Juniper Networks Books)', ref: '60-semisenior/bgp-mpls/dayone-mpls-for-enterprise-engineers.md', url: 'https://www.juniper.net/dayone',
      points: ['Capítulo 3: VRF, RD (ejemplo de dos VRF con el mismo prefijo), RT, MP-BGP, PE-CE con BGP y OSPF. Solo resumido.'] },
    { title: 'L. Peterson y B. Davie, Computer Networks: A Systems Approach', ref: '10-libros/systems-approach/scaling_mpls.md', url: 'https://book.systemsapproach.org/scaling/mpls.html',
      points: ['§4.4.3: MPLS como túnel, pila de etiquetas y VPN de capa 3. Adaptado con atribución; CC BY 4.0.'] },
    { title: 'I. Pepelnjak y otros, netlab-examples', ref: '70-labs/netlab-examples/MPLS/vpn-simple/', url: 'https://github.com/ipspace/netlab-examples',
      points: ['Topología vpn-simple: dos PE, VRF red y blue, LDP y BGP VPN, cuatro hosts. Licencia MIT; los pasos del lab son propios.'] },
  ],
};
