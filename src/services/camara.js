import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
import { esNativo } from 'src/utils/plataforma'

// Fotos del preoperacional: SIEMPRE con la cámara (no desde la galería), para que
// sean del momento. Se comprimen a máximo 1280 px y JPEG 70 %: ~200 KB por foto.

const MAX_LADO = 1280
const CALIDAD = 0.7

export const comprimirImagen = async (blob, { maxLado = MAX_LADO, calidad = CALIDAD } = {}) => {
  const bitmap = await createImageBitmap(blob) // respeta la orientación de la foto
  const escala = Math.min(1, maxLado / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * escala)
  canvas.height = Math.round(bitmap.height * escala)
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close?.()
  return new Promise((resolve, reject) =>
    canvas.toBlob((resultado) => (resultado ? resolve(resultado) : reject(new Error('No se pudo procesar la foto'))), 'image/jpeg', calidad),
  )
}

// En el navegador (pruebas): selector de archivo; en celulares web abre la cámara
const elegirArchivoWeb = () =>
  new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/*'
    input.capture = 'environment'
    input.onchange = () => resolve(input.files?.[0] ?? null)
    input.oncancel = () => resolve(null)
    input.click()
  })

// Devuelve un Blob JPEG comprimido, o null si el usuario canceló
export const tomarFoto = async () => {
  let original = null

  if (esNativo) {
    try {
      const foto = await Camera.getPhoto({
        source: CameraSource.Camera,
        resultType: CameraResultType.Uri,
        quality: 70,
        width: MAX_LADO,
        height: MAX_LADO,
        correctOrientation: true,
        saveToGallery: false,
      })
      original = await (await fetch(foto.webPath)).blob()
    } catch (error) {
      if (/cancel/i.test(error?.message ?? '')) return null
      throw error
    }
  } else {
    original = await elegirArchivoWeb()
    if (!original) return null
  }

  return comprimirImagen(original)
}
