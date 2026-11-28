// Sube un archivo directo a Supabase Storage con la URL firmada que entrega el backend.
// No usa el cliente "api" porque es otro servidor (no lleva nuestro token).

export const subirConUrlFirmada = async (signedUrl, blob, contentType, { timeoutMs = 60000 } = {}) => {
  const controller = new AbortController()
  const temporizador = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const resp = await fetch(signedUrl, {
      method: 'PUT',
      headers: { 'Content-Type': contentType, 'x-upsert': 'true' },
      body: blob,
      signal: controller.signal,
    })
    if (!resp.ok) {
      const texto = await resp.text().catch(() => '')
      const error = new Error(`Error ${resp.status} subiendo archivo: ${texto.slice(0, 200)}`)
      // URL vencida o error del servidor: se reintenta pidiendo URLs nuevas
      error.reintentable = true
      throw error
    }
  } catch (error) {
    if (error.name === 'AbortError') {
      const e = new Error('La subida tardó demasiado (señal débil)')
      e.reintentable = true
      throw e
    }
    if (error.reintentable === undefined) error.reintentable = true // sin red
    throw error
  } finally {
    clearTimeout(temporizador)
  }
}
