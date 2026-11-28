// Textos de documentos y mantenimiento de vehículos
export const DOCUMENTOS = {
  soat: 'SOAT',
  tecnomecanica: 'Tecnomecánica',
  poliza: 'Póliza',
}

export const ESTADOS_DOCUMENTO = {
  vigente: { texto: 'Vigente', color: 'positive', icono: 'check_circle' },
  por_vencer: { texto: 'Por vencer', color: 'orange', icono: 'schedule' },
  vencido: { texto: 'Vencido', color: 'negative', icono: 'error' },
  sin_fecha: { texto: 'Sin fecha', color: 'grey-5', icono: 'help' },
}

export const ESTADOS_MANTENIMIENTO = {
  al_dia: { texto: 'Al día', color: 'positive' },
  proximo: { texto: 'Próximo', color: 'orange' },
  vencido: { texto: 'Vencido', color: 'negative' },
  sin_dato: { texto: 'Sin dato', color: 'grey-5' },
}

export const TIPOS_VEHICULO = [
  { label: 'Moto', value: 'moto' },
  { label: 'Carro', value: 'carro' },
]

export const PROPIEDADES = [
  { label: 'Empresa', value: 'empresa' },
  { label: 'Personal', value: 'personal' },
]
