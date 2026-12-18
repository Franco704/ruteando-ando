// Registro de juegos: las lecciones los nombran por id en su campo juegos.
import { arpFalso } from './arp-falso.js';
import { encapsula } from './encapsula.js';
import { latenciaJuego } from './latencia.js';
import { subnettingJuego } from './subnetting.js';
import { cabeceraJuego } from './cabecera.js';
import { switchJuego } from './switch.js';
import { stpJuego } from './stp.js';
import { lpmJuego, ospfJuego } from './ruteo.js';
import { notacionJuego, euiJuego } from './ipv6.js';
import { doraJuego, dnsJuego } from './servicios.js';
import { aclJuego } from './acl.js';
import { protocoloJuego, tcpJuego } from './trafico.js';
import { triageJuego } from './triage.js';
import { bgpJuego } from './bgp.js';
import { lspJuego } from './lsp.js';
import { tresCapasJuego, qosJuego } from './diseno.js';
import { playbookJuego } from './playbook.js';
import { desafiosJuego } from './desafios.js';
import { vlanJuego } from './vlan.js';
import { filtrosJuego } from './filtros.js';
import { ikeJuego } from './ike.js';
import { vrfJuego } from './vrf.js';

export const JUEGOS = Object.fromEntries([arpFalso, encapsula, latenciaJuego, subnettingJuego, cabeceraJuego, switchJuego, stpJuego, lpmJuego, ospfJuego, notacionJuego, euiJuego, doraJuego, dnsJuego, aclJuego, protocoloJuego, tcpJuego, triageJuego, bgpJuego, lspJuego, tresCapasJuego, qosJuego, playbookJuego, desafiosJuego, vlanJuego, filtrosJuego, ikeJuego, vrfJuego].map((j) => [j.id, j]));
