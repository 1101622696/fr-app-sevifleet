// Registro de "procesadores" de la cola: cómo se envía cada tipo de registro.
// Cada módulo registra el suyo (2C: preoperacional; 2D: iniciar y finalizar ronda).
//
// Un procesador recibe el ítem y un ayudante para guardar avances parciales:
//   registrarProcesador('preoperacional', async (item, { guardarProgreso }) => { ... })
// - Si termina sin lanzar error: el ítem se borra de la cola (y sus archivos).
// - Si lanza un error: la cola decide si reintentar o marcarlo como rechazado.
//   Para forzar la decisión, el error puede traer error.reintentable = true/false.

const procesadores = new Map()

export const registrarProcesador = (tipo, procesar) => {
  procesadores.set(tipo, procesar)
}

export const obtenerProcesador = (tipo) => procesadores.get(tipo)
