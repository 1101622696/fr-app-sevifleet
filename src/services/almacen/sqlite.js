import { CapacitorSQLite, SQLiteConnection } from '@capacitor-community/sqlite'

// Almacén local en el APK: SQLite (sobrevive a cierres de la app y reinicios del celular).
// Tablas:
// - cola: lo que falta enviar al servidor (preoperacionales, inicio/fin de ronda)
// - cache: catálogos descargados (vehículos, plantillas, configuración)

const NOMBRE_BD = 'preoperacionales'
const sqlite = new SQLiteConnection(CapacitorSQLite)
let db = null

const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS cola (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    uuid TEXT NOT NULL UNIQUE,
    tipo TEXT NOT NULL,
    usuario_id INTEGER NOT NULL,
    descripcion TEXT,
    payload TEXT NOT NULL,
    depende_de TEXT,
    estado TEXT NOT NULL DEFAULT 'pendiente',
    intentos INTEGER NOT NULL DEFAULT 0,
    proximo_intento INTEGER NOT NULL DEFAULT 0,
    ultimo_error TEXT,
    creado_en INTEGER NOT NULL,
    actualizado_en INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS cache (
    clave TEXT PRIMARY KEY,
    valor TEXT NOT NULL,
    actualizado_en INTEGER NOT NULL
  );
`

const aItem = (f) => ({
  id: f.id,
  uuid: f.uuid,
  tipo: f.tipo,
  usuarioId: f.usuario_id,
  descripcion: f.descripcion,
  payload: JSON.parse(f.payload),
  dependeDe: f.depende_de,
  estado: f.estado,
  intentos: f.intentos,
  proximoIntento: f.proximo_intento,
  ultimoError: f.ultimo_error,
  creadoEn: f.creado_en,
  actualizadoEn: f.actualizado_en,
})

const COLUMNAS = {
  descripcion: 'descripcion',
  payload: 'payload',
  estado: 'estado',
  intentos: 'intentos',
  proximoIntento: 'proximo_intento',
  ultimoError: 'ultimo_error',
}

export const iniciar = async () => {
  if (db) return
  // Con recarga en caliente (quasar dev) la conexión puede quedar abierta: se reutiliza
  const consistente = (await sqlite.checkConnectionsConsistency()).result
  const existe = (await sqlite.isConnection(NOMBRE_BD, false)).result
  db =
    consistente && existe
      ? await sqlite.retrieveConnection(NOMBRE_BD, false)
      : await sqlite.createConnection(NOMBRE_BD, false, 'no-encryption', 1, false)
  await db.open()
  await db.execute(ESQUEMA)
}

export const cola = {
  async insertar(item) {
    const ahora = Date.now()
    const res = await db.run(
      `INSERT INTO cola (uuid, tipo, usuario_id, descripcion, payload, depende_de, creado_en, actualizado_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [item.uuid, item.tipo, item.usuarioId, item.descripcion ?? null, JSON.stringify(item.payload), item.dependeDe ?? null, ahora, ahora],
    )
    return res.changes?.lastId
  },

  async listar() {
    const res = await db.query('SELECT * FROM cola ORDER BY id ASC')
    return (res.values ?? []).map(aItem)
  },

  async obtenerPorUuid(uuid) {
    const res = await db.query('SELECT * FROM cola WHERE uuid = ?', [uuid])
    return res.values?.[0] ? aItem(res.values[0]) : null
  },

  async actualizar(id, cambios) {
    const sets = []
    const valores = []
    for (const [campo, valor] of Object.entries(cambios)) {
      const columna = COLUMNAS[campo]
      if (!columna) continue
      sets.push(`${columna} = ?`)
      valores.push(campo === 'payload' ? JSON.stringify(valor) : valor)
    }
    if (sets.length === 0) return
    sets.push('actualizado_en = ?')
    valores.push(Date.now(), id)
    await db.run(`UPDATE cola SET ${sets.join(', ')} WHERE id = ?`, valores)
  },

  async eliminar(id) {
    await db.run('DELETE FROM cola WHERE id = ?', [id])
  },

  // Si la app se cerró en medio de un envío, el ítem quedó "enviando": vuelve a pendiente
  async resetearEnviando() {
    await db.run(`UPDATE cola SET estado = 'pendiente' WHERE estado = 'enviando'`)
  },
}

export const cache = {
  async leer(clave) {
    const res = await db.query('SELECT valor, actualizado_en FROM cache WHERE clave = ?', [clave])
    const fila = res.values?.[0]
    return fila ? { valor: JSON.parse(fila.valor), actualizadoEn: fila.actualizado_en } : null
  },

  async guardar(clave, valor) {
    await db.run(
      `INSERT INTO cache (clave, valor, actualizado_en) VALUES (?, ?, ?)
       ON CONFLICT(clave) DO UPDATE SET valor = excluded.valor, actualizado_en = excluded.actualizado_en`,
      [clave, JSON.stringify(valor), Date.now()],
    )
  },

  async borrar(clave) {
    await db.run('DELETE FROM cache WHERE clave = ?', [clave])
  },
}
