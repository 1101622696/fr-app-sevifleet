import { App } from '@capacitor/app'
import { esNativo } from 'src/utils/plataforma'

// Versión instalada de la app (versionName de Android). En web no aplica: null.
let version = null

export const cargarVersionApp = async () => {
  if (!esNativo) return null
  try {
    version = (await App.getInfo()).version
  } catch {
    version = null
  }
  return version
}

export const versionApp = () => version

// Datos de la última respuesta 426 (para la pantalla "Actualiza la app")
export const desactualizada = { versionMinima: null, urlDescarga: null }

// "1.0.10" > "1.0.9"
export const esMenor = (a, b) => {
  const x = String(a ?? '').split('.').map((n) => parseInt(n, 10) || 0)
  const y = String(b ?? '').split('.').map((n) => parseInt(n, 10) || 0)
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) < (y[i] ?? 0)
  }
  return false
}
