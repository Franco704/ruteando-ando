// Unidad 3, lección 3. Texto propio adaptado de CNP3 (principles_dv, principles_linkstate, protocols_routing), CC BY-SA 3.0.
export const dvLs = {
  id: 'dv-ls',
  unidad: 3,
  title: 'Vector distancia y estado de enlace',
  keywords: 'vector distancia distance vector estado de enlace link state rip ospf is-is bellman-ford dijkstra cuenta al infinito count to infinity split horizon poison reverse lsp lsa lsdb inundacion flooding hello igp egp',
  tldr: 'Hay dos formas de que los routers armen sus tablas solos. Con vector distancia, cada uno le cuenta a sus vecinos a qué distancia está de cada destino. Con estado de enlace, cada uno le cuenta a toda la red quiénes son sus vecinos, y cada router calcula el mapa completo con Dijkstra.',
  goals: [
    'Explicar cómo converge un protocolo de vector distancia y por qué puede contar al infinito.',
    'Explicar split horizon y poison reverse, y su límite.',
    'Explicar las piezas de estado de enlace: HELLO, LSP, inundación, base de datos y Dijkstra.',
    'Calcular a mano el camino más barato con Dijkstra.',
  ],
  body: `
<h2>El problema</h2>
<p>Con diez routers, escribir estáticas en cada uno ya es un trabajo; con cien, imposible. Y una estática no se entera si un enlace se cae. Queremos que los routers descubran solos los destinos, elijan el camino más corto y se recuperen de fallas. Dentro de una organización eso lo hace un <strong>protocolo de ruteo interior</strong> (IGP): RIP, OSPF o IS-IS. Entre organizaciones se usa BGP (unidad 9), que además aplica políticas.</p>

<h2>Cómo funciona</h2>
<h3>Vector distancia: “te cuento lo que sé”</h3>
<p>Cada router tiene, para cada destino, un costo y el enlace por el que sale. Cada N segundos les manda a todos sus vecinos un <strong>vector de distancias</strong>: la lista “destino, costo”. Al recibir un vector por un enlace, suma el costo de ese enlace a cada entrada y actualiza su tabla si:</p>
<ul>
  <li>el destino es nuevo,</li>
  <li>el camino nuevo es más barato, o</li>
  <li>la ruta actual ya pasaba por ese vecino (su información es la que manda, aunque empeore).</li>
</ul>
<p>Cada router solo conoce el costo y el primer salto, nunca el camino entero. Si una ruta no se refresca en 3×N segundos, se marca con costo infinito, se avisa y después se borra.</p>

<h3>La cuenta al infinito</h3>
<p>Ejemplo de CNP3: A y D están unidos, y D es la única puerta hacia B, C y E. Se cae el enlace de D hacia E. D marca B, C y E como inalcanzables, pero justo antes A le manda su vector, que dice “B a 3”. D no sabe que ese camino pasaba por él mismo: lo cree y anota “B a 4 por A”. A ve que su ruta por D empeoró y la sube a 5. D la sube a 6… y así, hasta llegar al infinito. Mientras tanto, los paquetes para B rebotan entre A y D.</p>
<p>Por eso RIP define <strong>16 = infinito</strong>: la cuenta termina rápido, pero ninguna red RIP puede tener caminos de más de 15 saltos.</p>
<p>Dos parches:</p>
<ul>
  <li><strong>Split horizon</strong>: no le anuncio a un vecino las rutas que aprendí de él.</li>
  <li><strong>Poison reverse</strong>: se las anuncio, pero con costo infinito, para que las descarte de inmediato.</li>
</ul>
<p>Ninguno arregla todos los casos: con tres o más routers en un ciclo y un vector perdido, la cuenta al infinito puede volver.</p>

<h3>Estado de enlace: “le cuento a todos quiénes son mis vecinos”</h3>
<ol>
  <li><strong>HELLO.</strong> Cada router manda HELLO cada N segundos por cada interfaz. Así descubre a sus vecinos. Si deja de recibirlos durante k×N segundos, da el enlace por caído. Los HELLO no se reenvían.</li>
  <li><strong>LSP.</strong> Cada router arma un paquete de estado de enlace con su identidad, un número de secuencia, una edad y la lista de sus enlaces con su costo. En OSPF se llama LSA.</li>
  <li><strong>Inundación.</strong> El LSP se manda por todos los enlaces. Quien lo recibe se fija en su base de datos (LSDB): si es más nuevo que el que tenía, lo guarda y lo reenvía por todos los enlaces menos por el que entró; si no, lo descarta. Hay acuses de recibo y retransmisiones, así que todos terminan con la misma LSDB.</li>
  <li><strong>Dijkstra.</strong> Con la LSDB, cada router tiene el mapa entero y calcula el árbol de caminos más cortos con raíz en sí mismo. De ese árbol sale su tabla.</li>
</ol>
<p>Un enlace se usa solo si <strong>los dos extremos</strong> lo anuncian (chequeo de doble vía). Una caída se difunde con un solo LSP; un enlace nuevo espera a los dos. La edad hace que el LSP de un router muerto termine expirando.</p>

<h3>Dijkstra a mano</h3>
<p>Empezás con costo 0 en vos mismo e infinito en el resto. En cada paso tomás el router no fijado con menor costo, lo fijás, y para cada vecino suyo probás si llegar a través de él es más barato. Cuando están todos fijados, el primer salto de cada camino es la tabla de ruteo. El juego de abajo te pide hacerlo.</p>

<div class="table-wrap"><table>
  <thead><tr><th></th><th>Vector distancia (RIP)</th><th>Estado de enlace (OSPF, IS-IS)</th></tr></thead>
  <tbody>
    <tr><td>Qué manda</td><td>Su tabla resumida, a sus vecinos</td><td>Sus enlaces, a toda el área</td></tr>
    <tr><td>Qué conoce</td><td>Costo y primer salto</td><td>El mapa completo</td></tr>
    <tr><td>Cálculo</td><td>Distribuido (Bellman-Ford)</td><td>Local en cada router (Dijkstra)</td></tr>
    <tr><td>Ante una falla</td><td>Lento, puede contar al infinito</td><td>Un LSP nuevo y recálculo</td></tr>
    <tr><td>Costo</td><td>Poca memoria y CPU</td><td>Más memoria y CPU; se escala con áreas</td></tr>
  </tbody>
</table></div>

<h2>Comandos</h2>
<p>La configuración de OSPF va en la lección siguiente. RIP aparece en la captura de la lección de ruteo entre VLAN (unidad 2): un router manda respuestas RIPv1 por UDP 520 a broadcast en cada VLAN.</p>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Creerle al vecino.</strong> Un protocolo de vector distancia cree lo que le dicen. Una PC que habla RIP en una LAN donde los routers escuchan puede anunciar “la default, a costo 1” y quedarse con el tráfico. Las interfaces hacia usuarios no deberían escuchar protocolos de ruteo, y si lo hacen, con autenticación.</li>
  <li><strong>El mapa es información.</strong> Quien captura LSA de OSPF ve la topología: routers, enlaces, costos y prefijos. Para un atacante dentro de la red es un plano gratis.</li>
  <li><strong>Inestabilidad.</strong> Un enlace que sube y baja sin parar (flapping) genera LSA nuevos y recálculos en todos los routers. Varias redes que aparecen y desaparecen en los registros de ruteo valen una investigación.</li>
</ul>
<div class="note verificar sin-fuente"><p>Los ataques de inyección de rutas y el uso de las interfaces pasivas no tienen fuente en la carpeta.</p></div>

<!--juegos-->

<h2>Para leer más</h2>
<p>CNP3 (O. Bonaventure, CC BY-SA 3.0) trae el pseudocódigo de vector distancia, split horizon y poison reverse, la cuenta al infinito y la inundación en sus capítulos “Distance vector routing” y “Link state routing”; esta lección los adapta. RIP está en RFC 2453 (y 2080 para IPv6) y OSPF en RFC 2328; las dos RFC de RIP no están en la carpeta.</p>
`,
  juegos: ['ospf-costo'],
  quiz: [
    { q: 'En vector distancia, ¿qué sabe un router sobre un destino lejano?', o: ['El camino entero', 'El costo y el primer salto', 'Solo que existe', 'La lista de enlaces de toda la red'], a: 1,
      e: 'Solo el resumen que le pasaron sus vecinos, más el costo del enlace.' },
    { q: '¿Por qué RIP usa 16 como infinito?', o: ['Por el tamaño del campo de TTL', 'Para que la cuenta al infinito termine rápido, a costa de limitar el diámetro de la red a 15 saltos', 'Porque IPv4 tiene 16 bits de red', 'Porque se manda cada 16 segundos'], a: 1,
      e: 'Con un infinito bajo, el rebote entre dos routers dura pocas rondas.' },
    { q: 'Split horizon significa…', o: ['No anunciarle a un vecino las rutas aprendidas de él', 'Anunciar todo a todos', 'Dividir la red en áreas', 'Mandar el vector solo cada 30 s'], a: 0,
      e: 'Poison reverse es la variante que se las anuncia con costo infinito.' },
    { q: 'Un router de estado de enlace recibe un LSP que ya tiene en su base de datos. ¿Qué hace?', o: ['Lo reenvía por todos los enlaces', 'Lo descarta: ya lo inundó antes', 'Recalcula Dijkstra', 'Lo devuelve al que lo mandó'], a: 1,
      e: 'Solo se reenvía un LSP más nuevo que el guardado; así la inundación termina.' },
    { q: 'R1–R2 cuesta 10, R1–R3 cuesta 1, R3–R4 cuesta 1 y R4–R2 cuesta 1. ¿Por dónde va R1 a R2?', o: ['Directo, es un solo salto', 'Por R3 y R4, con costo 3', 'Por R4, con costo 2', 'Reparte entre los dos caminos'], a: 1,
      e: 'El camino directo cuesta 10; R1→R3→R4→R2 cuesta 1+1+1 = 3.' },
    { q: 'Un enlace aparece solo en el LSP de uno de sus dos routers. ¿Qué hacen los demás?', o: ['Lo usan igual', 'No lo usan: el chequeo de doble vía pide que lo anuncien los dos', 'Lo usan solo en ese sentido', 'Borran los dos LSP'], a: 1,
      e: 'Así una caída se propaga con un solo LSP.' },
    { q: 'Un equipo de usuario empieza a anunciar una ruta por defecto por RIP. ¿Qué riesgo hay?', o: ['Ninguno, RIP ignora a los hosts', 'Si los routers lo escuchan, pueden mandarle tráfico: se queda con lo que va hacia afuera', 'Solo se cae RIP', 'El switch lo bloquea'], a: 1,
      e: 'Vector distancia cree lo que le dicen. Las interfaces de usuario no deberían escuchar protocolos de ruteo.' },
  ],
  sources: [
    { title: 'O. Bonaventure, CNP3, Distance vector routing', ref: '10-libros/cnp3-bonaventure/principles_dv.md', url: 'https://www.computer-networking.info/',
      points: ['Pseudocódigo de envío y recepción de vectores, temporizador de 3×N.', 'Ejemplo de cuenta al infinito entre A y D tras la caída de D–E; 16 = infinito.', 'Split horizon y poison reverse, y el caso de cuatro routers en que no alcanzan.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'O. Bonaventure, CNP3, Link state routing', ref: '10-libros/cnp3-bonaventure/principles_linkstate.md', url: 'https://www.computer-networking.info/',
      points: ['HELLO cada N segundos y caída a los k×N.', 'LSP, LSDB, inundación confiable con pseudocódigo.', 'Chequeo de doble vía, edad de los LSP y Dijkstra con raíz en cada router.', 'Licencia CC BY-SA 3.0.'] },
    { title: 'O. Bonaventure, CNP3, Routing in IP networks', ref: '10-libros/cnp3-bonaventure/protocols_routing.md', url: 'https://www.computer-networking.info/',
      points: ['IGP contra EGP; RIP (vector distancia, métrica máxima 15) y OSPF o IS-IS (estado de enlace).'] },
  ],
};
