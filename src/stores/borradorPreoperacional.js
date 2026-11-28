import { defineStore } from 'pinia'
import { ref } from 'vue'
import { cacheLocal } from 'src/services/almacen'
import { guardarArchivo, borrarArchivo, borrarArchivosDe } from 'src/services/archivosLocales'
import { nuevoUuid } from 'src/utils/uuid'
import { fechaHora } from 'src/utils/formato'
import { FOTOS_FIJAS, MAX_NOVEDADES, calcularResultado } from 'src/utils/preoperacional'
import { useAuthStore } from './auth'
import { useSincronizacionStore } from './sincronizacion'
import { useRondaStore } from './ronda'

// Preoperacional en curso. Se guarda en el celular después de cada cambio:
// en Android, abrir la cámara puede hacer que el sistema cierre la app por memoria;
// al volver, el conductor continúa donde iba (con sus fotos).
//
// Las fotos se guardan en pendientes/<uuid>/, la misma carpeta que luego usa la cola.

const CLAVE = 'borrador_preoperacional'

const vacio = (usuarioId) => ({
  uuid: nuevoUuid(),
  usuarioId,
  creadoEn: Date.now(),
  paso: 1,
  vehiculoId: null,
  plantillaId: null,
  solicitudId: null,
  kilometraje: null,
  respuestas: {}, // { idPregunta: { valor, componentes, nota } }
  observaciones: '',
  fotos: {}, // { delantera: ruta, ... }
  novedades: [], // [{ id, ruta, nota }]
  firmaRuta: null,
})

export const useBorradorPreoperacionalStore = defineStore('borradorPreoperacional', () => {
  const borrador = ref(null)

  const persistir = async () => {
    if (borrador.value) await cacheLocal.guardar(CLAVE, JSON.parse(JSON.stringify(borrador.value)))
  }

  let temporizador = null
  const persistirLuego = () => {
    clearTimeout(temporizador)
    temporizador = setTimeout(persistir, 400)
  }

  // Borrador guardado del mismo usuario (o null)
  const leerGuardado = async () => {
    const guardado = await cacheLocal.leer(CLAVE)
    return guardado?.valor?.usuarioId === useAuthStore().usuario?.id ? guardado.valor : null
  }

  const nuevo = () => {
    borrador.value = vacio(useAuthStore().usuario?.id)
  }

  const restaurar = (guardado) => {
    borrador.value = guardado
  }

  // Borra el borrador y sus fotos
  const descartar = async () => {
    if (borrador.value) await borrarArchivosDe(borrador.value.uuid)
    borrador.value = null
    await cacheLocal.borrar(CLAVE)
  }

  // --- Fotos y firma (cada archivo nuevo lleva su hora en el nombre; el anterior se borra) ---

  const guardarFoto = async (tipo, blob) => {
    const b = borrador.value
    const ruta = await guardarArchivo(b.uuid, `${tipo}-${Date.now()}.jpg`, blob)
    await borrarArchivo(b.fotos[tipo])
    b.fotos = { ...b.fotos, [tipo]: ruta }
    await persistir()
  }

  const agregarNovedad = async (blob) => {
    const b = borrador.value
    if (b.novedades.length >= MAX_NOVEDADES) return
    const ruta = await guardarArchivo(b.uuid, `novedad-${Date.now()}.jpg`, blob)
    b.novedades = [...b.novedades, { id: Date.now(), ruta, nota: '' }]
    await persistir()
  }

  const quitarNovedad = async (id) => {
    const b = borrador.value
    const novedad = b.novedades.find((n) => n.id === id)
    await borrarArchivo(novedad?.ruta)
    b.novedades = b.novedades.filter((n) => n.id !== id)
    await persistir()
  }

  const guardarFirma = async (blob) => {
    const b = borrador.value
    const ruta = await guardarArchivo(b.uuid, `firma-${Date.now()}.png`, blob)
    await borrarArchivo(b.firmaRuta)
    b.firmaRuta = ruta
    await persistir()
  }

  // --- Terminar: pasa a la cola de envío ---

  const finalizar = async ({ vehiculo, plantilla }) => {
    const b = borrador.value
    const realizadoEn = new Date().toISOString()
    const novedades = b.novedades.map((n, i) => ({ ...n, orden: i + 1 }))
    const preguntas = [...plantilla.preguntas].sort((x, y) => x.orden - y.orden)

    const respuestas = preguntas.map((p) => {
      const r = b.respuestas[p.id]
      return {
        id: p.id,
        valor: r.valor,
        componentes: r.valor === 'NC' ? r.componentes : [],
        nota: r.valor === 'NC' ? r.nota?.trim() || null : null,
      }
    })
    const observaciones = b.observaciones?.trim() || null
    const { resultado } = calcularResultado(preguntas, b.respuestas, { observaciones, hayNovedades: novedades.length > 0 })

    const payload = {
      // Lo que recibe el backend
      uuidCliente: b.uuid,
      vehiculoId: vehiculo.id,
      plantillaId: plantilla.id,
      realizadoEn,
      kilometraje: Number(b.kilometraje),
      respuestas,
      observaciones,
      solicitudId: b.solicitudId ?? null,
      fotos: [
        ...FOTOS_FIJAS.map(({ tipo }) => ({ tipo, orden: 0 })),
        ...novedades.map((n) => ({ tipo: 'novedad', orden: n.orden, nota: n.nota?.trim() || null })),
      ],
      // Uso interno de la app (no se envía): archivos locales y resumen para mostrar
      _archivos: [
        ...FOTOS_FIJAS.map(({ tipo }) => ({ tipo, orden: 0, ruta: b.fotos[tipo] })),
        ...novedades.map((n) => ({ tipo: 'novedad', orden: n.orden, ruta: n.ruta })),
        { tipo: 'firma', orden: 0, ruta: b.firmaRuta },
      ],
      _resumen: { placa: vehiculo.placa, tipoVehiculo: vehiculo.tipo, resultado, realizadoEn },
    }

    await useSincronizacionStore().encolar({
      tipo: 'preoperacional',
      uuid: b.uuid,
      descripcion: `Preoperacional ${vehiculo.placa} · ${fechaHora(realizadoEn)}`,
      payload,
    })

    // Se anota para que la ronda sepa, aun sin señal, que hay un preoperacional vigente
    await useRondaStore().registrarPreoperacional({ uuid: b.uuid, vehiculoId: vehiculo.id, realizadoEn })

    // Los archivos NO se borran: ahora son de la cola (se borran al enviarse)
    borrador.value = null
    await cacheLocal.borrar(CLAVE)
    return { uuid: b.uuid, resultado }
  }

  return {
    borrador,
    persistir,
    persistirLuego,
    leerGuardado,
    nuevo,
    restaurar,
    descartar,
    guardarFoto,
    agregarNovedad,
    quitarNovedad,
    guardarFirma,
    finalizar,
  }
})
