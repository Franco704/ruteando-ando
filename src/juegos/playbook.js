// Juego U12: Completá el playbook. Módulos y parámetros de la colección cisco.ios (docs de ios_command, ios_config,
// ios_facts, ios_vlans y ios_static_routes, GPL v3: solo resumidos). Los estados de los módulos de recursos siguen los
// ejemplos de ios_vlans: replaced cambia solo las VLAN listadas y deja el resto; overridden borra las que no están en la
// lista; deleted sin config borra todas. El nombre por defecto "VLANxxxx" y la MTU 1500 son los de los ejemplos.
import { azar, elegir, mezclar } from '../nucleo.js';

const DEF = (id) => ({ nombre: `VLAN${String(id).padStart(4, '0')}`, mtu: 1500 });
const definidos = (c) => Object.fromEntries(Object.entries(c).filter(([k, v]) => k !== 'id' && v !== undefined));

// Puro. antes = { id: { nombre, mtu } }; config = [{ id, nombre?, mtu? }]. Devuelve el estado de las VLAN después.
export function aplicarEstado(antes, config, estado) {
  const r = estado === 'overridden' ? {} : structuredClone(antes);
  if (estado === 'deleted') {
    if (!config.length) return {};
    for (const c of config) delete r[c.id];
    return r;
  }
  for (const c of config) r[c.id] = { ...(estado === 'merged' ? antes[c.id] ?? DEF(c.id) : DEF(c.id)), ...definidos(c) };
  return r;
}

const ESTADOS = ['merged', 'replaced', 'overridden', 'deleted'];
const igual = (a, b) => JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort());

// Arma un caso del nivel difícil donde el estado correcto es el único que da ese resultado.
export function armarEstado() {
  for (;;) {
    const ids = mezclar([10, 20, 30, 40, 50, 60]).slice(0, 3 + azar(2)).sort((a, b) => a - b);
    const antes = Object.fromEntries(ids.map((id) => [id, { nombre: elegir(['ventas', 'voz', 'camaras', 'wifi', 'admin', 'impresoras']) + id, mtu: elegir([1500, 1500, 1000]) }]));
    const nuevo = elegir([70, 80, 90]);
    const config = mezclar([...ids.slice(0, 1 + azar(2)), ...(azar(2) ? [nuevo] : [])]).map((id) => ({ id, nombre: azar(3) ? `nueva${id}` : undefined, mtu: azar(2) ? undefined : elegir([1000, 1400]) }))
      .filter((c) => c.nombre || c.mtu);
    if (!config.length) continue;
    const estado = elegir(ESTADOS);
    const despues = aplicarEstado(antes, config, estado);
    if (ESTADOS.filter((e) => igual(aplicarEstado(antes, config, e), despues)).length === 1) return { antes, config, estado, despues };
  }
}

const tabla = (v) => `<div class="table-wrap"><table><tr><th>VLAN</th><th>Nombre</th><th>MTU</th></tr>${Object.keys(v).sort((a, b) => a - b).map((id) => `<tr><td>${id}</td><td>${v[id].nombre}</td><td>${v[id].mtu}</td></tr>`).join('') || '<tr><td colspan="3">(ninguna, salvo la 1)</td></tr>'}</table></div>`;
const yaml = (s) => `<pre>${s}</pre>`;

const MODULOS = [
  ['Ver la salida de <code>show ip interface brief</code> en todos los routers', 'cisco.ios.ios_command', 'Corre comandos de visualización y devuelve la salida; no entra en modo configuración.'],
  ['Poner una descripción en la interfaz GigabitEthernet1 con las líneas de CLI de siempre', 'cisco.ios.ios_config', 'Trabaja con líneas de configuración y sus “padres” (la sección donde van).'],
  ['Juntar versión, modelo, número de serie y direcciones de cada equipo, como datos', 'cisco.ios.ios_facts', 'Devuelve los datos del equipo como variables ansible_net_…'],
  ['Asegurar que existan las VLAN 10, 20 y 30 con su nombre, describiéndolas como datos', 'cisco.ios.ios_vlans', 'Es un módulo de recursos: describís el estado deseado y el módulo calcula los comandos.'],
  ['Agregar una ruta por defecto hacia 203.0.113.1, describiéndola como datos', 'cisco.ios.ios_static_routes', 'Módulo de recursos para rutas estáticas.'],
];
const PARAMS = [
  ['cisco.ios.ios_config:\n  lines:\n    - description enlace a R2\n  ____: interface GigabitEthernet1', 'parents', ['parents', 'commands', 'section', 'before'], 'Las líneas van dentro de la sección que indica parents; sin parents, se buscan entre los comandos globales.'],
  ['cisco.ios.ios_config:\n  ____: true          # copia de la running-config antes de cambiar nada', 'backup', ['backup', 'save_when', 'defaults', 'replace'], 'backup guarda la configuración completa en la carpeta backup antes de tocar el equipo.'],
  ['cisco.ios.ios_config:\n  lines:\n    - ntp server 192.0.2.10\n  ____: modified      # guardar en la startup-config solo si cambió', 'save_when', ['save_when', 'backup', 'match', 'after'], 'Sin save_when (por defecto never) los cambios quedan solo en la running-config.'],
  ['cisco.ios.ios_config:\n  diff_against: intended\n  ____: "{{ lookup(\'file\', \'maestra.cfg\') }}"', 'intended_config', ['intended_config', 'running_config', 'src', 'content'], 'Compara la running-config con la configuración maestra sin cambiar nada: un control de cumplimiento.'],
  ['cisco.ios.ios_command:\n  ____:\n    - show version\n    - show ip route', 'commands', ['commands', 'lines', 'parents', 'config'], 'ios_command recibe la lista commands.'],
  ['cisco.ios.ios_command:\n  commands: show ip ospf neighbor\n  ____:\n    - result[0] contains FULL', 'wait_for', ['wait_for', 'match', 'retries', 'when'], 'wait_for repite el comando (retries veces, cada interval segundos) hasta que la condición se cumpla.'],
  ['cisco.ios.ios_vlans:\n  config:\n    - vlan_id: 10\n      name: ventas\n  state: ____         # no toca el equipo: solo devuelve los comandos', 'rendered', ['rendered', 'gathered', 'parsed', 'merged'], 'rendered transforma la config en comandos sin conectarse; gathered lee el equipo y devuelve datos; parsed convierte una salida que le pasás.'],
  ['cisco.ios.ios_vlans:\n  state: ____         # leer las VLAN del equipo como datos', 'gathered', ['gathered', 'rendered', 'parsed', 'overridden'], 'gathered lee la configuración del equipo y la devuelve estructurada, sin cambiar nada.'],
];

function generar(nivel) {
  if (nivel === 'facil') {
    const [meta, ok, por] = elegir(MODULOS);
    const opciones = mezclar([ok, ...mezclar(MODULOS.map((m) => m[1]).filter((m) => m !== ok)).slice(0, 3)]);
    return {
      html: `<p>Querés esto. ¿Qué módulo completa la tarea?</p><p><strong>${meta}</strong></p>${yaml('- name: la tarea\n  ____:\n    ...')}`,
      opciones, correcta: opciones.indexOf(ok),
      explicacion: `<p><code>${ok}</code>: ${por}</p>`,
    };
  }
  if (nivel === 'medio') {
    const [y, ok, ops, por] = elegir(PARAMS);
    const opciones = mezclar(ops);
    return { html: `<p>¿Qué va en el lugar de <code>____</code>?</p>${yaml(y)}`, opciones, correcta: opciones.indexOf(ok), explicacion: `<p><code>${ok}</code>. ${por}</p>` };
  }
  const { antes, config, estado, despues } = armarEstado();
  const cfg = config.map((c) => `    - vlan_id: ${c.id}${c.nombre ? `\n      name: ${c.nombre}` : ''}${c.mtu ? `\n      mtu: ${c.mtu}` : ''}`).join('\n');
  return {
    html: `<p>Antes:</p>${tabla(antes)}${yaml(`cisco.ios.ios_vlans:\n  config:\n${cfg}\n  state: ____`)}<p>Después:</p>${tabla(despues)}<p>¿Qué estado se usó?</p>`,
    opciones: ESTADOS, correcta: ESTADOS.indexOf(estado),
    explicacion: `<p><strong>${estado}</strong>. merged suma o cambia solo lo que escribiste y deja el resto; replaced reemplaza entera cada VLAN listada (lo que no escribiste vuelve al valor por defecto) y no toca las otras; overridden deja exactamente lo listado y borra las demás; deleted borra las listadas.</p>`,
  };
}

export const playbookJuego = {
  id: 'playbook',
  titulo: 'Completá el playbook',
  intro: 'Tareas de Ansible con un hueco: elegí el módulo de cisco.ios (fácil), el parámetro que falta (medio) o el estado de un módulo de recursos mirando cómo quedaron las VLAN (difícil).',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
