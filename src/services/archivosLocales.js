import { Filesystem, Directory } from '@capacitor/filesystem'
import { esNativo } from 'src/utils/plataforma'
import { archivos as archivosWeb } from './almacen/indexeddb'

// Fotos y firmas pendientes de subir. Cada registro de la cola guarda sus archivos
// en su propia carpeta: pendientes/<uuid>/. Al enviarse (o descartarse) se borra la carpeta.
// APK: carpeta privada de la app (no requiere permisos de almacenamiento).
// Navegador: IndexedDB.

const RAIZ = 'pendientes'
export const carpetaDe = (uuid) => `${RAIZ}/${uuid}`

const blobABase64 = (blob) =>
  new Promise((resolve, reject) => {
    const lector = new FileReader()
    lector.onload = () => resolve(String(lector.result).split(',')[1])
    lector.onerror = () => reject(lector.error)
    lector.readAsDataURL(blob)
  })

const base64ABlob = (base64, tipo) => {
  const binario = atob(base64)
  const bytes = new Uint8Array(binario.length)
  for (let i = 0; i < binario.length; i++) bytes[i] = binario.charCodeAt(i)
  return new Blob([bytes], { type: tipo })
}

// Devuelve la ruta con la que luego se lee el archivo
export const guardarArchivo = async (uuid, nombre, blob) => {
  const ruta = `${carpetaDe(uuid)}/${nombre}`
  if (esNativo) {
    await Filesystem.writeFile({ path: ruta, data: await blobABase64(blob), directory: Directory.Data, recursive: true })
  } else {
    await archivosWeb.guardar(ruta, blob)
  }
  return ruta
}

// null si el archivo ya no existe
export const leerArchivo = async (ruta, tipo = 'image/jpeg') => {
  try {
    if (esNativo) {
      const { data } = await Filesystem.readFile({ path: ruta, directory: Directory.Data })
      return typeof data === 'string' ? base64ABlob(data, tipo) : data
    }
    return await archivosWeb.leer(ruta)
  } catch {
    return null
  }
}

export const borrarArchivosDe = async (uuid) => {
  try {
    if (esNativo) await Filesystem.rmdir({ path: carpetaDe(uuid), directory: Directory.Data, recursive: true })
    else await archivosWeb.borrarCarpeta(`${carpetaDe(uuid)}/`)
  } catch {
    // la carpeta ya no existía
  }
}

// Borra un solo archivo (ej. al repetir una foto)
export const borrarArchivo = async (ruta) => {
  if (!ruta) return
  try {
    if (esNativo) await Filesystem.deleteFile({ path: ruta, directory: Directory.Data })
    else await archivosWeb.borrar(ruta)
  } catch {
    // ya no existía
  }
}
