// Las 13 unidades más la de integradores (ver ruteando-ando-fuentes/INDICE.md) y las lecciones escritas hasta ahora.
// u: color del nivel con que arranca la unidad (p1 = N1, p2 = N2, p3 = N3), reusa los tokens de parcial.
import { bancoDeTrabajo } from './lecciones/banco-de-trabajo.js';
import { capas } from './lecciones/capas.js';
import { medios } from './lecciones/medios.js';
import { virtualizacion } from './lecciones/virtualizacion.js';
import { cliIos } from './lecciones/cli-ios.js';
import { ipv4Direcciones } from './lecciones/ipv4-direcciones.js';
import { subnetting } from './lecciones/subnetting.js';
import { cidr } from './lecciones/cidr.js';
import { especiales } from './lecciones/especiales.js';
import { cabeceraIpv4 } from './lecciones/cabecera-ipv4.js';
import { icmp } from './lecciones/icmp.js';
import { diagCliente } from './lecciones/diag-cliente.js';
import { ethernet } from './lecciones/ethernet.js';
import { switchAprende } from './lecciones/switch-aprende.js';
import { arp } from './lecciones/arp.js';
import { vlan } from './lecciones/vlan.js';
import { interVlan } from './lecciones/inter-vlan.js';
import { stp } from './lecciones/stp.js';
import { etherchannel } from './lecciones/etherchannel.js';
import { cdpLldp } from './lecciones/cdp-lldp.js';
import { puertosAcceso } from './lecciones/puertos-acceso.js';
import { tablaRuteo } from './lecciones/tabla-ruteo.js';
import { estaticas } from './lecciones/estaticas.js';
import { dvLs } from './lecciones/dv-ls.js';
import { ospfv2 } from './lecciones/ospfv2.js';
import { ospfv3 } from './lecciones/ospfv3.js';
import { fhrp } from './lecciones/fhrp.js';
import { ipv6Direcciones } from './lecciones/ipv6-direcciones.js';
import { ipv6Tipos } from './lecciones/ipv6-tipos.js';
import { cabeceraIpv6 } from './lecciones/cabecera-ipv6.js';
import { icmpv6Ndp } from './lecciones/icmpv6-ndp.js';
import { slaacDhcpv6 } from './lecciones/slaac-dhcpv6.js';
import { ipv6Seguridad } from './lecciones/ipv6-seguridad.js';
import { dhcp } from './lecciones/dhcp.js';
import { dns } from './lecciones/dns.js';
import { ntp } from './lecciones/ntp.js';
import { snmp } from './lecciones/snmp.js';
import { syslog } from './lecciones/syslog.js';
import { transferencia } from './lecciones/transferencia.js';
import { nat } from './lecciones/nat.js';
import { firewall } from './lecciones/firewall.js';
import { acl } from './lecciones/acl.js';
import { seguridadL2 } from './lecciones/seguridad-l2.js';
import { aaa } from './lecciones/aaa.js';
import { ipsec } from './lecciones/ipsec.js';
import { wireshark } from './lecciones/wireshark.js';
import { udp } from './lecciones/udp.js';
import { tcp } from './lecciones/tcp.js';
import { conversaciones } from './lecciones/conversaciones.js';
import { capturaGrande } from './lecciones/captura-grande.js';
import { nsm } from './lecciones/nsm.js';
import { zeek } from './lecciones/zeek.js';
import { suricata } from './lecciones/suricata.js';
import { tlsDnsCifrado } from './lecciones/tls-dns-cifrado.js';
import { netflow } from './lecciones/netflow.js';
import { securityOnion } from './lecciones/security-onion.js';
import { incidentes } from './lecciones/incidentes.js';
import { sistemasAutonomos } from './lecciones/sistemas-autonomos.js';
import { sesionesBgp } from './lecciones/sesiones-bgp.js';
import { mejorRuta } from './lecciones/mejor-ruta.js';
import { politicas } from './lecciones/politicas.js';
import { rpki } from './lecciones/rpki.js';
import { flowspec } from './lecciones/flowspec.js';
import { gre } from './lecciones/gre.js';
import { mpls } from './lecciones/mpls.js';
import { ldp } from './lecciones/ldp.js';
import { vrfLite } from './lecciones/vrf-lite.js';
import { l3vpn } from './lecciones/l3vpn.js';
import { vxlanEvpn } from './lecciones/vxlan-evpn.js';
import { campus } from './lecciones/campus.js';
import { wlan } from './lecciones/wlan.js';
import { qos } from './lecciones/qos.js';
import { altaDisponibilidad } from './lecciones/alta-disponibilidad.js';
import { wan } from './lecciones/wan.js';
import { zeroTrust } from './lecciones/zero-trust.js';
import { gestion } from './lecciones/gestion.js';
import { ansible } from './lecciones/ansible.js';
import { playbooks } from './lecciones/playbooks.js';
import { iaOperaciones } from './lecciones/ia-operaciones.js';
import { troubleshooting } from './lecciones/troubleshooting.js';
import { integradorN1 } from './lecciones/integrador-n1.js';
import { integradorN2 } from './lecciones/integrador-n2.js';
import { integradorN3 } from './lecciones/integrador-n3.js';
import { desafiosCaptura } from './lecciones/desafios-captura.js';

export const UNIDADES = [
  { n: 0, nivel: 'N1', u: 'p1', title: 'Entorno y capa física', blurb: 'banco de trabajo, capas, medios, virtualización y la CLI de IOS' },
  { n: 1, nivel: 'N1', u: 'p1', title: 'Direccionamiento IPv4 y subnetting', blurb: 'direcciones, máscaras, CIDR, privadas y especiales' },
  { n: 2, nivel: 'N1', u: 'p1', title: 'Switching, VLAN, STP, EtherChannel', blurb: 'Ethernet, ARP, tabla MAC, VLAN, árbol de expansión' },
  { n: 3, nivel: 'N1', u: 'p1', title: 'Routing: estático, OSPFv2/v3, FHRP', blurb: 'rutas estáticas, estado de enlace y gateways redundantes' },
  { n: 4, nivel: 'N1–N3', u: 'p1', title: 'IPv6', blurb: 'direcciones, ICMPv6, NDP, SLAAC y DHCPv6' },
  { n: 5, nivel: 'N1', u: 'p1', title: 'Servicios: DHCP, DNS, NAT, NTP, SNMP, Syslog', blurb: 'lo que hace andar una red todos los días' },
  { n: 6, nivel: 'N1–N2', u: 'p1', title: 'Seguridad de la red: ACL, L2, AAA, IPsec', blurb: 'filtrado, protecciones de capa 2, RADIUS/TACACS+ y túneles' },
  { n: 7, nivel: 'N1–N2', u: 'p1', title: 'Captura y análisis de tráfico', blurb: 'Wireshark, filtros, TCP y UDP de cerca' },
  { n: 8, nivel: 'N2', u: 'p2', title: 'Monitoreo y detección (NSM, SOC)', blurb: 'Zeek, Suricata, flujos NetFlow, Security Onion y respuesta a incidentes' },
  { n: 9, nivel: 'N3', u: 'p3', title: 'BGP y routing de Internet', blurb: 'sesiones, atributos, políticas y RPKI' },
  { n: 10, nivel: 'N3', u: 'p3', title: 'MPLS, VPN L3 y overlays', blurb: 'etiquetas, VRF, VPN BGP/MPLS, VXLAN y EVPN' },
  { n: 11, nivel: 'N3', u: 'p3', title: 'Diseño: campus, WAN, QoS, Zero Trust', blurb: 'jerarquía de campus, DiffServ, WAN con DMVPN y SD-WAN, y arquitectura Zero Trust' },
  { n: 12, nivel: 'N1–N3', u: 'p1', title: 'Operación y automatización', blurb: 'Ansible cisco.ios contra labs de containerlab' },
  { n: 13, nivel: 'N1–N3', u: 'final', title: 'Integradores y desafíos de captura', blurb: 'una red completa, una investigación SOC, BGP con dos proveedores y preguntas sobre capturas reales' },
];

// En el orden de las unidades: es el orden de lectura y de las flechas ← →
export const LECCIONES = [bancoDeTrabajo, capas, medios, virtualizacion, cliIos,
  ipv4Direcciones, subnetting, cidr, especiales, cabeceraIpv4, icmp, diagCliente,
  ethernet, switchAprende, arp, vlan, interVlan, stp, etherchannel, cdpLldp, puertosAcceso,
  tablaRuteo, estaticas, dvLs, ospfv2, ospfv3, fhrp,
  ipv6Direcciones, ipv6Tipos, cabeceraIpv6, icmpv6Ndp, slaacDhcpv6, ipv6Seguridad,
  dhcp, dns, ntp, snmp, syslog, transferencia, nat,
  firewall, acl, seguridadL2, aaa, ipsec,
  wireshark, udp, tcp, conversaciones, capturaGrande,
  nsm, zeek, suricata, tlsDnsCifrado, netflow, securityOnion, incidentes,
  sistemasAutonomos, sesionesBgp, mejorRuta, politicas, rpki, flowspec,
  gre, mpls, ldp, vrfLite, l3vpn, vxlanEvpn,
  campus, wlan, qos, altaDisponibilidad, wan, zeroTrust,
  gestion, ansible, playbooks, iaOperaciones, troubleshooting,
  integradorN1, integradorN2, integradorN3, desafiosCaptura];
export const unidad = (n) => UNIDADES.find((x) => x.n === n);
export const leccionesDe = (n) => LECCIONES.filter((l) => l.unidad === n);
