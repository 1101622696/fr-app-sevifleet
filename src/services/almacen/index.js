import { esNativo } from 'src/utils/plataforma'
import * as sqlite from './sqlite'
import * as indexeddb from './indexeddb'

// Punto único de acceso al almacenamiento local.
// APK: SQLite. Navegador: IndexedDB. Misma interfaz en los dos.
const motor = esNativo ? sqlite : indexeddb

export const iniciarAlmacen = () => motor.iniciar()
export const colaLocal = motor.cola
export const cacheLocal = motor.cache
