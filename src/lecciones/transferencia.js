// Unidad 5, lección 6. Sin RFC en la carpeta (SSH, FTP y TFTP no están): todo con aviso "sin fuente", salvo lo que se
// ve en The Ultimate PCAP (leída con tshark, contraseñas recortadas). Comandos IOS a verificar.
export const transferencia = {
  id: 'transferencia',
  unidad: 5,
  title: 'Mover archivos: SSH, SCP, SFTP, FTP y TFTP',
  keywords: 'transferencia archivos ssh scp sftp ftp tftp puerto 22 21 20 69 modo pasivo activo pasv port 227 write request read request bloque 512 copy running-config tftp scp flash respaldo imagen ios ip scp server enable archive texto en claro',
  tldr: 'Para respaldar configuraciones y cargar imágenes hay que mover archivos entre equipos. FTP y TFTP son viejos y mandan todo en claro (TFTP ni siquiera pide usuario). SCP y SFTP van dentro de SSH: autenticado y cifrado. En una red de hoy, SFTP o SCP; TFTP solo donde no hay otra.',
  goals: [
    'Comparar TFTP, FTP, SCP y SFTP: transporte, puertos, autenticación y cifrado.',
    'Entender los modos activo y pasivo de FTP y cómo se calcula el puerto.',
    'Respaldar la configuración de un router y cargar un archivo con SCP o TFTP.',
    'Reconocer en una captura credenciales y archivos que viajan en claro.',
  ],
  body: `
<h2>El problema</h2>
<p>La configuración de un router vive en el router. Si se rompe, se reemplaza o alguien la cambia mal, hace falta una copia afuera. Lo mismo al revés: para actualizar el sistema operativo hay que llevarle un archivo de cientos de megas. Hay varias formas de mover archivos, y la diferencia que más importa es si alguien en el medio puede leer (o cambiar) lo que viaja.</p>

<h2>Cómo funciona</h2>
<div class="table-wrap"><table>
  <thead><tr><th></th><th>TFTP</th><th>FTP</th><th>SCP</th><th>SFTP</th></tr></thead>
  <tbody>
    <tr><td>Transporte</td><td>UDP 69</td><td>TCP 21 (control) + otra conexión para datos</td><td>SSH, TCP 22</td><td>SSH, TCP 22</td></tr>
    <tr><td>Usuario y contraseña</td><td>No tiene</td><td>Sí, en claro</td><td>Sí (o clave pública)</td><td>Sí (o clave pública)</td></tr>
    <tr><td>Cifrado</td><td>No</td><td>No</td><td>Sí</td><td>Sí</td></tr>
    <tr><td>Listar, borrar, renombrar</td><td>No: solo leer o escribir un archivo</td><td>Sí</td><td>No: solo copiar</td><td>Sí</td></tr>
  </tbody>
</table></div>

<h3>TFTP: lo mínimo</h3>
<p>TFTP es tan simple que entra en la memoria de arranque de un equipo. El cliente pide leer (RRQ) o escribir (WRQ) un archivo al puerto 69; el servidor contesta desde otro puerto, elegido para esa transferencia, y desde ahí van <strong>bloques de 512 bytes</strong> numerados, cada uno confirmado con un ACK antes de mandar el siguiente. Un bloque de menos de 512 bytes marca el final. No hay usuario, contraseña ni cifrado: cualquiera que llegue al servidor puede leer o pisar archivos, y cualquiera en el camino ve el contenido.</p>

<h3>FTP: dos conexiones</h3>
<p>FTP usa una conexión de <strong>control</strong> al puerto 21, donde viajan comandos de texto (<code>USER</code>, <code>PASS</code>, <code>RETR</code>, <code>STOR</code>) y respuestas con código (<code>230</code> = entraste). Cada archivo o listado va por otra conexión, de <strong>datos</strong>:</p>
<ul>
  <li><strong>Activo</strong>: el cliente dice en qué puerto escucha (<code>PORT</code>) y el servidor se conecta a él desde su puerto 20. Un firewall o un NAT del lado del cliente suele bloquear esa conexión entrante.</li>
  <li><strong>Pasivo</strong>: el cliente pide <code>PASV</code>, el servidor responde <code>227</code> con una IP y un puerto escritos como seis números, y el cliente se conecta. El puerto es el quinto número × 256 + el sexto.</li>
</ul>

<h3>SCP y SFTP: dentro de SSH</h3>
<p>Los dos usan una sesión SSH (la misma del acceso remoto que se configuró en la unidad 0), así que heredan su autenticación y su cifrado. SCP solo copia; SFTP es un protocolo de archivos completo (listar, borrar, renombrar, retomar). Para el router, hacen falta un usuario, un nombre de dominio, claves RSA y SSH andando.</p>
<div class="note verificar sin-fuente"><p>SSH (RFC 4251 a 4254), FTP (RFC 959) y TFTP (RFC 1350) no están en la carpeta: puertos, comandos y funcionamiento de esta sección se comprueban en la captura de abajo, pero no con la norma.</p></div>

<h2>La captura</h2>
<p>The Ultimate PCAP (Johannes Weber) tiene los tres casos. Contraseñas recortadas.</p>
<pre><span class="c">TFTP: un router guarda una copia de su configuración</span>
5928  192.168.121.2:54445 → 192.168.110.10:69     Write Request "CCNP-LAB-R2-Mar--3-20-02-38.701-7", octet
5929  192.168.110.10:1556 → 192.168.121.2:54445   ACK bloque 0       <span class="c">contesta desde otro puerto</span>
5932  192.168.121.2:54445 → 192.168.110.10:1556   datos, 516 bytes  <span class="c">4 de cabecera + 512</span>
5933                                                ACK bloque 1
      …  10 bloques; el último de 488 bytes cierra la transferencia (5096 bytes en total)

<span class="c">FTP: un cliente FileZilla entra a un servidor</span>
22955 10.82.185.11:51072 → 5.35.226.136:21   USER ftp1119456-…
22958                                         PASS 98fD…          <span class="c">la contraseña, legible</span>
22960 respuesta                               230 User … logged in
22981                                         PASV
22982 respuesta                               227 Entering Passive Mode (5,35,226,136,201,196)
22984 10.82.185.11:51075 → 5.35.226.136:51652   <span class="c">201 × 256 + 196 = 51652: la conexión de datos</span>

<span class="c">SSH: acceso a un router por IPv6</span>
5211  cliente  → 2003:51:6012:121::2:22   SSH-2.0-OpenSSH_7.2p2 Ubuntu-4ubuntu2.1
5213  router   →                          SSH-2.0-Cisco-1.25   <span class="c">lo único legible: las versiones</span></pre>
<ul>
  <li>El archivo de TFTP es la configuración completa del router, con la fecha y hora en el nombre (un respaldo automático). Viaja entera en claro: quien capture ese tráfico tiene las contraseñas cifradas del router, las communities de SNMP y el plan de direcciones.</li>
  <li>El FTP muestra usuario y contraseña tal cual. El cliente repite el login siete segundos después (paquetes 23022 a 23025): la misma contraseña, otra vez a la vista.</li>
  <li>De la sesión SSH solo se ve quién habla con quién y qué versiones usan. El syslog de la lección anterior registra la misma conexión: la ACL de las VTY del router la dejó pasar (paquete 5239).</li>
</ul>

<h2>Comandos</h2>
<pre><span class="c">IOS: respaldar y restaurar</span>
R1# copy running-config tftp:                      <span class="c">pide la IP del servidor y el nombre</span>
R1# copy running-config scp://admin@192.168.99.40/r1.cfg
R1# copy scp://admin@192.168.99.40/c2900-nueva.bin flash:
R1# show flash:                                     <span class="c">qué hay y cuánto lugar queda</span>
R1# verify /md5 flash:c2900-nueva.bin               <span class="c">comparar con el hash publicado</span>

<span class="c">IOS: el router como servidor SCP (con SSH ya configurado)</span>
R1(config)# ip scp server enable

<span class="c">IOS: respaldos automáticos al guardar</span>
R1(config)# archive
R1(config-archive)# path scp://admin:clave@192.168.99.40/$h-$t
R1(config-archive)# write-memory</pre>
<div class="note verificar"><p>Comandos de IOS a verificar en Packet Tracer (tiene servidor TFTP y FTP en el equipo Server; SCP puede no estar).</p></div>
<pre><span class="c">Linux</span>
scp admin@192.0.2.1:running-config r1.cfg       <span class="c">bajar la configuración de un router</span>
sftp admin@192.0.2.50                            <span class="c">sesión interactiva: ls, get, put</span>
sha256sum imagen.bin                             <span class="c">el hash antes de subirla</span></pre>
<div class="note verificar sin-fuente"><p>Comandos de Linux sin fuente en la carpeta.</p></div>

<h2>Mirada SOC</h2>
<ul>
  <li><strong>Credenciales en claro.</strong> FTP y Telnet en la red son contraseñas regaladas a cualquiera que capture. Un filtro <code>ftp.request.command == "PASS"</code> en Wireshark las encuentra en segundos.</li>
  <li><strong>El servidor TFTP es un tesoro.</strong> Guarda las configuraciones de todos los equipos y no pide contraseña. Tiene que estar en una red de gestión, con ACL que solo dejen llegar a los equipos de red.</li>
  <li><strong>Archivos que salen.</strong> Una transferencia grande por FTP o SFTP hacia afuera, a una hora rara, es la forma clásica de sacar datos. El tamaño y el destino importan aunque el contenido vaya cifrado.</li>
  <li><strong>Imágenes alteradas.</strong> Una imagen de sistema operativo modificada es una puerta trasera en el equipo. Siempre se compara el hash con el que publica el fabricante antes de cargarla.</li>
</ul>
<div class="note verificar sin-fuente"><p>Las prácticas de esta sección no tienen fuente en la carpeta.</p></div>

<h2>Para leer más</h2>
<p>Este tema no tiene RFC en la carpeta. Las normas son RFC 1350 (TFTP), RFC 959 (FTP) y RFC 4251 a 4254 (SSH); SFTP nunca llegó a RFC y se define en borradores del IETF. El temario CCNA v2.0 lo pide como tema 4.2: manejar archivos de configuración y de software con SFTP y SCP.</p>
`,
  quiz: [
    { q: '¿Qué protocolo usarías para respaldar la configuración de un router a través de una red que no controlás?', o: ['TFTP', 'FTP', 'SCP o SFTP', 'Telnet'], a: 2,
      e: 'Son los únicos de la lista que cifran y autentican.' },
    { q: '¿Qué tiene TFTP que lo hace peligroso?', o: ['Usa TCP', 'No pide usuario ni contraseña y no cifra nada', 'Es muy lento', 'Usa el puerto 22'], a: 1,
      e: 'Quien llegue al servidor lee o pisa archivos; quien esté en el camino ve el contenido.' },
    { q: 'Un servidor FTP responde <code>227 Entering Passive Mode (10,0,0,5,19,137)</code>. ¿A qué puerto se conecta el cliente?', o: ['19137', '5001', '137', '21'], a: 1,
      e: '19 × 256 + 137 = 4864 + 137 = 5001, en 10.0.0.5.' },
    { q: 'Un cliente FTP detrás de un NAT no puede listar archivos, pero sí entrar. ¿Qué probás?', o: ['Cambiar a modo pasivo', 'Cambiar la contraseña', 'Usar el puerto 69', 'Desactivar DNS'], a: 0,
      e: 'En activo, el servidor intenta conectarse al cliente y el NAT o el firewall lo bloquean.' },
    { q: 'En la captura, una transferencia TFTP tiene nueve bloques de 512 bytes y uno de 488. ¿Cómo sabe el servidor que terminó?', o: ['Por un mensaje FIN', 'Porque el último bloque tiene menos de 512 bytes', 'Por un tiempo de espera', 'Porque el cliente cierra la conexión TCP'], a: 1,
      e: 'Si el archivo midiera justo un múltiplo de 512, haría falta un último bloque vacío.' },
    { q: 'En una captura con SSH, ¿qué se puede leer?', o: ['Los comandos que escribió el usuario', 'La contraseña', 'Las direcciones, los puertos y las versiones del cliente y del servidor', 'El archivo copiado'], a: 2,
      e: 'El resto va cifrado.' },
    { q: 'Antes de cargar una imagen nueva de IOS, ¿qué verificás?', o: ['Que pese menos de 100 MB', 'Que su hash coincida con el que publica el fabricante', 'Que el nombre termine en .bin', 'Nada'], a: 1,
      e: 'Una imagen alterada es una puerta trasera.' },
  ],
  sources: [
    { title: 'J. Weber, The Ultimate PCAP', ref: '40-trafico/muestras/The-Ultimate-PCAP.pcapng.md', url: 'https://weberblog.net/the-ultimate-pcap/',
      points: ['Paquetes 5928 a 5951 (TFTP), 22955 a 23035 (FTP pasivo con login en claro) y 5211 a 5213 (SSH), leídos con tshark. Contraseñas recortadas; el contenido del respaldo no se muestra.'] },
    { title: 'Cisco, CCNA 200-301 v2.0 Exam Topics', ref: '20-ccna/temario-ccna-v2.0.md',
      points: ['4.2 Manage device configuration and software files using secure file transfer operations with SFTP/SCP. Solo nombra el tema.'] },
  ],
};
