// Reglas del preoperacional del lado de la app. Son las mismas del backend:
// aquí sirven para mostrar el resultado ANTES de enviar; el backend vuelve a calcularlo.

export const FOTOS_FIJAS = [
  { tipo: 'delantera', etiqueta: 'Delantera', icono: 'arrow_upward' },
  { tipo: 'lateral_izquierda', etiqueta: 'Lateral izquierda', icono: 'arrow_back' },
  { tipo: 'lateral_derecha', etiqueta: 'Lateral derecha', icono: 'arrow_forward' },
  { tipo: 'trasera', etiqueta: 'Trasera', icono: 'arrow_downward' },
]

export const MAX_NOVEDADES = 3

// Deben coincidir con los componentes de la sección "Documentación" de las plantillas
export const COMPONENTES_DOCUMENTO = {
  soat: 'SOAT',
  tecnomecanica: 'Revisión técnico-mecánica',
}

export const RESULTADOS = {
  conforme: { texto: 'Conforme', color: 'positive', icono: 'check_circle' },
  conforme_con_observaciones: { texto: 'Conforme con observaciones', color: 'orange-8', icono: 'info' },
  no_conforme: { texto: 'No conforme', color: 'negative', icono: 'report' },
}

export const VALORES = {
  C: { texto: 'C', descripcion: 'Cumple', color: 'positive' },
  NC: { texto: 'NC', descripcion: 'No cumple', color: 'negative' },
  NA: { texto: 'N/A', descripcion: 'No aplica', color: 'grey-7' },
}

// "2026-11-23" en hora de Colombia
export const hoyBogota = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })

// Documentos vencidos según el catálogo guardado en el celular (vence < hoy)
export const documentosVencidos = (vehiculo) => {
  const hoy = hoyBogota()
  const vencidos = []
  if (vehiculo?.soat?.vence && vehiculo.soat.vence < hoy) vencidos.push(COMPONENTES_DOCUMENTO.soat)
  if (vehiculo?.tecnomecanica?.vence && vehiculo.tecnomecanica.vence < hoy) vencidos.push(COMPONENTES_DOCUMENTO.tecnomecanica)
  return vencidos
}

/**
 * NC en sección crítica => no_conforme
 * Otro NC, observaciones o fotos de novedad => conforme_con_observaciones
 * @param {Array} preguntas  de la plantilla
 * @param {Object} respuestas { [idPregunta]: { valor, componentes, nota } }
 */
export const calcularResultado = (preguntas, respuestas, { observaciones, hayNovedades }) => {
  const fallas = preguntas
    .filter((p) => p.critica && respuestas[p.id]?.valor === 'NC')
    .map((p) => ({ id: p.id, titulo: p.titulo, componentes: respuestas[p.id].componentes ?? [] }))

  if (fallas.length) return { resultado: 'no_conforme', fallas }
  const hayNC = preguntas.some((p) => respuestas[p.id]?.valor === 'NC')
  if (hayNC || observaciones?.trim() || hayNovedades) return { resultado: 'conforme_con_observaciones', fallas }
  return { resultado: 'conforme', fallas }
}
