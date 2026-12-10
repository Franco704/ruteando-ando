// Juego U0: ¿cuánto tarda el paquete? Latencia = propagación + transmisión + cola (Systems Approach §1.5.1).
// Velocidad de la luz según el medio, de la misma sección: 2,3 × 10⁸ m/s en cobre y 2,0 × 10⁸ m/s en fibra.
import { azar, elegir, mezclar } from '../nucleo.js';

export const MEDIOS = { cobre: 2.3e8, fibra: 2.0e8 };

// Puro: segundos. distancia en metros, bytes, bps, cola en segundos
export const latencia = ({ distancia = 0, medio = 'cobre', bytes, bps, cola = 0 }) => distancia / MEDIOS[medio] + (bytes * 8) / bps + cola;

export function formato(s) {
  const [v, u] = s < 1e-3 ? [s * 1e6, 'µs'] : s < 1 ? [s * 1e3, 'ms'] : [s, 's'];
  return `${v.toLocaleString('es-AR', { maximumSignificantDigits: 3 })} ${u}`;
}
const bpsTxt = (b) => (b >= 1e9 ? `${b / 1e9} Gbps` : `${b / 1e6} Mbps`);
const bytesTxt = (b) => (b >= 1e6 ? `${(b / 1e6).toLocaleString('es-AR')} MB` : `${b.toLocaleString('es-AR')} bytes`);

export function generar(nivel) {
  const bps = elegir([10e6, 100e6, 1e9]);
  const bytes = nivel === 'dificil' ? elegir([1e6, 5e6, 25e6]) : elegir([64, 500, 1000, 1500]);
  const medio = elegir(Object.keys(MEDIOS));
  const distancia = nivel === 'facil' ? 0 : elegir(nivel === 'medio' ? [100, 2000, 50e3] : [100e3, 1200e3, 4000e3]);
  const cola = nivel === 'dificil' ? elegir([0, 2e-3, 10e-3]) : 0;
  const caso = { distancia, medio, bytes, bps, cola };
  const t = latencia(caso);
  const prop = distancia / MEDIOS[medio], trans = (bytes * 8) / bps;
  // Errores típicos: olvidar el ×8, tomar la velocidad del vacío, olvidar un término
  const malos = [prop + bytes / bps + cola, distancia / 3e8 + trans + cola, trans + cola, prop + cola, t * 1000, t * 8];
  const textos = [...new Set([formato(t), ...malos.filter((x) => x > 0).map(formato)])];
  const opciones = mezclar([textos[0], ...mezclar(textos.slice(1)).slice(0, 3)]);
  const enunciado = nivel === 'facil'
    ? `Una tarjeta manda una trama de <strong>${bytesTxt(bytes)}</strong> a <strong>${bpsTxt(bps)}</strong>. <strong>¿Cuánto tarda en transmitirla?</strong>`
    : `${nivel === 'dificil' ? 'Un archivo' : 'Un paquete'} de <strong>${bytesTxt(bytes)}</strong> viaja <strong>${(distancia / 1000).toLocaleString('es-AR')} km</strong> por <strong>${medio}</strong> en un enlace de <strong>${bpsTxt(bps)}</strong>${cola ? `, y espera <strong>${formato(cola)}</strong> en la cola de un router` : ''}. <strong>¿Cuál es la latencia total?</strong>`;
  return {
    html: `<p>${enunciado}</p>`,
    opciones, correcta: opciones.indexOf(formato(t)),
    explicacion: `<p>Transmisión = tamaño / ancho de banda = ${bytes.toLocaleString('es-AR')} × 8 bits / ${bpsTxt(bps)} = ${formato(trans)}.</p>
      ${distancia ? `<p>Propagación = distancia / velocidad en ${medio} = ${(distancia / 1000).toLocaleString('es-AR')} km / ${MEDIOS[medio] / 1e8 === 2.3 ? '2,3' : '2,0'} × 10⁸ m/s = ${formato(prop)}.</p>` : ''}
      ${cola ? `<p>Cola = ${formato(cola)}.</p>` : ''}
      ${nivel !== 'facil' ? `<p>Total = ${formato(t)}. ${trans > prop ? 'Acá manda la transmisión: más ancho de banda ayudaría.' : 'Acá manda la propagación: más ancho de banda casi no cambia nada.'}</p>` : ''}`,
  };
}

export const latenciaJuego = {
  id: 'latencia',
  titulo: '¿Cuánto tarda el paquete?',
  intro: 'Latencia = propagación + transmisión + cola. En fácil, solo la transmisión; en medio, se suma la distancia; en difícil, archivos grandes, enlaces largos y cola. Ojo con los bytes y los bits.',
  niveles: [{ id: 'facil', nombre: 'Fácil' }, { id: 'medio', nombre: 'Medio' }, { id: 'dificil', nombre: 'Difícil' }],
  generar,
};
