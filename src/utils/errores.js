// El backend siempre responde los errores como { error, codigo, detalles }.
// Estas funciones convierten cualquier error de axios en algo que se puede mostrar.

// Sin respuesta del servidor: no hay señal, el servidor no contesta o se agotó el tiempo
export const esErrorDeRed = (error) => !!error?.request && !error?.response

export const codigoDeError = (error) => error?.response?.data?.codigo ?? null

export const mensajeDeError = (error, porDefecto = 'Ocurrió un error inesperado') => {
  if (error?.response?.data?.error) return error.response.data.error
  if (error?.code === 'ECONNABORTED') return 'El servidor tardó demasiado en responder. Intenta de nuevo.'
  if (esErrorDeRed(error)) return 'Sin conexión con el servidor. Revisa tu señal.'
  return porDefecto
}
