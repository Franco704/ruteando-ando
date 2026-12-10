// Progreso guardado en el navegador: mejor puntaje de cada cuestionario y mejor racha de cada juego por nivel.
// Una lección cuenta como completada cuando su cuestionario se aprobó al menos una vez.
import { almacen } from '../nucleo.js';

export const APROBAR = 70;
const mejores = almacen.leer('ra-quiz', {});    // { [leccionId]: porcentaje }
const rachas = almacen.leer('ra-juegos', {});   // { [juegoId]: { [nivel]: mejor racha } }

const oyentes = new Set();
export const alCambiarProgreso = (fn) => oyentes.add(fn);
const avisar = () => oyentes.forEach((fn) => fn());

export const puntaje = (aciertos, total) => (total ? Math.round((aciertos / total) * 100) : 0);
export const mejorDe = (id) => mejores[id] ?? null;
export const completada = (id) => (mejores[id] ?? -1) >= APROBAR;
// Puro: lo usan el índice, la portada y los tests
export const resumen = (ids, tabla = mejores) => {
  const hechas = ids.filter((id) => (tabla[id] ?? -1) >= APROBAR).length;
  return { hechas, total: ids.length, pct: ids.length ? Math.round((hechas / ids.length) * 100) : 0 };
};

export function guardarPuntaje(id, pct) {
  if (pct <= (mejores[id] ?? -1)) return;
  mejores[id] = pct;
  almacen.guardar('ra-quiz', mejores);
  avisar();
}

export const mejorRacha = (juego, nivel) => rachas[juego]?.[nivel] ?? 0;
export function guardarRacha(juego, nivel, n) {
  if (n <= mejorRacha(juego, nivel)) return false;
  (rachas[juego] ||= {})[nivel] = n;
  almacen.guardar('ra-juegos', rachas);
  return true;
}
