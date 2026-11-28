// Almacén local en el navegador (panel web y pruebas con quasar dev): IndexedDB.
// Misma interfaz que sqlite.js, así el resto de la app no sabe cuál se usa.
// Además guarda los archivos (fotos y firma) como Blob en el store "archivos".

const NOMBRE_BD = 'preoperacionales'
const VERSION = 1
let db = null

const promesa = (request) =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

const tienda = (nombre, modo = 'readonly') => db.transaction(nombre, modo).objectStore(nombre)

export const iniciar = async () => {
  if (db) return
  db = await new Promise((resolve, reject) => {
    const request = indexedDB.open(NOMBRE_BD, VERSION)
    request.onupgradeneeded = () => {
      const base = request.result
      if (!base.objectStoreNames.contains('cola')) {
        const cola = base.createObjectStore('cola', { keyPath: 'id', autoIncrement: true })
        cola.createIndex('uuid', 'uuid', { unique: true })
      }
      if (!base.objectStoreNames.contains('cache')) base.createObjectStore('cache', { keyPath: 'clave' })
      if (!base.objectStoreNames.contains('archivos')) base.createObjectStore('archivos')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export const cola = {
  async insertar(item) {
    const ahora = Date.now()
    return promesa(
      tienda('cola', 'readwrite').add({
        uuid: item.uuid,
        tipo: item.tipo,
        usuarioId: item.usuarioId,
        descripcion: item.descripcion ?? null,
        payload: item.payload,
        dependeDe: item.dependeDe ?? null,
        estado: 'pendiente',
        intentos: 0,
        proximoIntento: 0,
        ultimoError: null,
        creadoEn: ahora,
        actualizadoEn: ahora,
      }),
    )
  },

  async listar() {
    const items = await promesa(tienda('cola').getAll())
    return items.sort((a, b) => a.id - b.id)
  },

  async obtenerPorUuid(uuid) {
    return (await promesa(tienda('cola').index('uuid').get(uuid))) ?? null
  },

  async actualizar(id, cambios) {
    const store = tienda('cola', 'readwrite')
    const actual = await promesa(store.get(id))
    if (!actual) return
    await promesa(store.put({ ...actual, ...cambios, actualizadoEn: Date.now() }))
  },

  async eliminar(id) {
    await promesa(tienda('cola', 'readwrite').delete(id))
  },

  async resetearEnviando() {
    for (const item of await this.listar()) {
      if (item.estado === 'enviando') await this.actualizar(item.id, { estado: 'pendiente' })
    }
  },
}

export const cache = {
  async leer(clave) {
    const fila = await promesa(tienda('cache').get(clave))
    return fila ? { valor: fila.valor, actualizadoEn: fila.actualizadoEn } : null
  },

  async guardar(clave, valor) {
    await promesa(tienda('cache', 'readwrite').put({ clave, valor, actualizadoEn: Date.now() }))
  },

  async borrar(clave) {
    await promesa(tienda('cache', 'readwrite').delete(clave))
  },
}

// Archivos (solo en navegador; en el APK van al sistema de archivos)
export const archivos = {
  guardar: (ruta, blob) => promesa(tienda('archivos', 'readwrite').put(blob, ruta)),
  leer: async (ruta) => (await promesa(tienda('archivos').get(ruta))) ?? null,
  borrar: (ruta) => promesa(tienda('archivos', 'readwrite').delete(ruta)),
  async borrarCarpeta(prefijo) {
    const rango = IDBKeyRange.bound(prefijo, `${prefijo}￿`)
    await promesa(tienda('archivos', 'readwrite').delete(rango))
  },
}
