<template>
  <q-page class="q-pa-md">
    <div class="text-h6 q-mb-md">Sistema</div>

    <q-tabs v-model="pestana" dense align="left" no-caps active-color="primary" indicator-color="primary" class="q-mb-md">
      <q-tab name="configuracion" icon="tune" label="Configuración" />
      <q-tab name="jobs" icon="schedule" label="Tareas programadas" />
      <q-tab name="sucursales" icon="store" label="Sucursales" />
      <q-tab name="drive" icon="add_to_drive" label="Google Drive" />
    </q-tabs>

    <!-- ================= Configuración ================= -->
    <q-card v-if="pestana === 'configuracion'" flat bordered>
      <q-list separator>
        <q-item v-for="c in configuracion" :key="c.clave" class="q-py-md">
          <q-item-section>
            <q-item-label class="text-weight-medium">{{ titulo(c.clave) }}</q-item-label>
            <q-item-label caption>{{ c.descripcion }}</q-item-label>
            <q-item-label caption class="text-grey-5">{{ c.clave }}</q-item-label>
          </q-item-section>
          <q-item-section side style="width: 380px; max-width: 50vw">
            <div class="row no-wrap items-start full-width q-gutter-sm">
              <q-input v-if="tipoDe(c) === 'numero'" v-model.number="borradores[c.clave]" dense outlined type="number" min="0" class="col" />
              <q-select
                v-else-if="tipoDe(c) === 'lista'"
                v-model="borradores[c.clave]"
                dense
                outlined
                multiple
                use-chips
                use-input
                hide-dropdown-icon
                new-value-mode="add-unique"
                input-debounce="0"
                class="col"
                :placeholder="borradores[c.clave]?.length ? '' : 'Escribe y Enter'"
              />
              <q-input v-else v-model="borradores[c.clave]" dense outlined class="col" />
              <q-btn
                unelevated
                dense
                no-caps
                color="primary"
                label="Guardar"
                :disable="!cambio(c)"
                :loading="guardandoClave === c.clave"
                @click="guardarConfig(c)"
              />
            </div>
          </q-item-section>
        </q-item>
      </q-list>
    </q-card>

    <!-- ================= Jobs ================= -->
    <template v-else-if="pestana === 'jobs'">
      <div class="row items-center q-mb-sm">
        <div class="text-caption text-grey-7 col">Horarios en hora de Colombia. Ejecutar a mano corre la tarea en segundo plano.</div>
        <q-btn flat round icon="refresh" :loading="cargandoJobs" @click="cargarJobs" />
      </div>
      <q-card flat bordered>
        <q-list separator>
          <q-item v-for="j in jobs" :key="j.nombre">
            <q-item-section avatar>
              <q-icon :name="iconoJob(j)" :color="colorJob(j)" />
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-weight-medium">{{ j.descripcion }}</q-item-label>
              <q-item-label caption>{{ cronLegible(j.cron) }} · {{ j.nombre }}</q-item-label>
              <q-item-label v-if="j.ultimaEjecucion" caption>
                Última: {{ fechaHora(j.ultimaEjecucion.iniciadoEn) }} · {{ ESTADO_JOB[j.ultimaEjecucion.estado] }}
                <template v-if="j.ultimaEjecucion.finalizadoEn">({{ segundos(j.ultimaEjecucion) }})</template>
              </q-item-label>
              <q-item-label v-else caption>Nunca se ha ejecutado</q-item-label>
              <q-item-label v-if="j.ultimaEjecucion?.error" caption class="text-negative">{{ j.ultimaEjecucion.error }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <div class="row q-gutter-xs">
                <q-btn flat dense no-caps color="primary" label="Historial" @click="verHistorial(j)" />
                <q-btn
                  outline
                  dense
                  no-caps
                  color="primary"
                  label="Ejecutar"
                  :disable="j.ultimaEjecucion?.estado === 'en_ejecucion'"
                  @click="ejecutar(j)"
                />
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </template>

    <!-- ================= Sucursales ================= -->
    <template v-else-if="pestana === 'sucursales'">
      <div class="row q-mb-sm">
        <q-space />
        <q-btn unelevated no-caps color="primary" icon="add" label="Nueva sucursal" @click="abrirSucursal(null)" />
      </div>
      <q-card flat bordered>
        <q-list separator>
          <q-item v-for="s in sucursalesTodas" :key="s.id">
            <q-item-section>
              <q-item-label :class="{ 'text-grey-6': !s.activo }">{{ s.nombre }}</q-item-label>
              <q-item-label caption>Código para el CSV: {{ s.codigo }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <div class="row items-center q-gutter-xs">
                <q-badge v-if="!s.activo" color="grey" label="Inactiva" />
                <q-btn flat dense round icon="edit" @click="abrirSucursal(s)" />
                <q-btn flat dense no-caps :color="s.activo ? 'negative' : 'positive'" :label="s.activo ? 'Desactivar' : 'Activar'" @click="cambiarSucursal(s)" />
              </div>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </template>

    <!-- ================= Drive ================= -->
    <q-card v-else flat bordered>
      <q-card-section>
        <div class="text-subtitle1">Archivo en Google Drive</div>
        <div class="text-body2 text-grey-8">
          Las fotos (PDF por preoperacional) y los puntos GPS de más de 30 días se mueven a la carpeta configurada en el servidor.
          Pruébalo antes del primer archivado.
        </div>
      </q-card-section>
      <q-card-section>
        <q-btn unelevated no-caps color="primary" icon="verified" label="Probar acceso a Drive" :loading="probandoDrive" @click="probarDrive" />
      </q-card-section>
      <q-card-section v-if="drive">
        <q-banner rounded :class="drive.enUnidadCompartida && drive.puedeEscribir ? 'bg-green-1' : 'bg-red-1'">
          <div><b>Carpeta:</b> {{ drive.carpeta }}</div>
          <div><b>En unidad compartida:</b> {{ drive.enUnidadCompartida ? 'Sí' : 'No' }}</div>
          <div><b>La cuenta de servicio puede escribir:</b> {{ drive.puedeEscribir ? 'Sí' : 'No' }}</div>
          <div v-if="drive.advertencia" class="text-negative q-mt-sm">{{ drive.advertencia }}</div>
        </q-banner>
      </q-card-section>
      <q-card-section v-if="errorDrive">
        <q-banner rounded class="bg-red-1 text-negative">{{ errorDrive }}</q-banner>
      </q-card-section>
    </q-card>

    <!-- Historial de un job -->
    <q-dialog v-model="dialogoHistorial">
      <q-card style="width: 640px; max-width: 95vw">
        <q-card-section class="text-h6">{{ jobHistorial?.descripcion }}</q-card-section>
        <q-list separator style="max-height: 60vh; overflow-y: auto">
          <q-expansion-item v-for="e in historial" :key="e.id" dense :icon="iconoEstado(e.estado)" :header-class="`text-${COLOR_JOB[e.estado]}`">
            <template #header>
              <q-item-section avatar><q-icon :name="iconoEstado(e.estado)" :color="COLOR_JOB[e.estado]" /></q-item-section>
              <q-item-section>
                <q-item-label>{{ fechaHora(e.iniciadoEn) }} · {{ ESTADO_JOB[e.estado] }}</q-item-label>
                <q-item-label caption>{{ e.finalizadoEn ? segundos(e) : 'en curso' }}</q-item-label>
              </q-item-section>
            </template>
            <q-card-section>
              <div v-if="e.error" class="text-negative q-mb-sm">{{ e.error }}</div>
              <pre v-if="e.resultado" class="text-caption bg-grey-2 q-pa-sm rounded-borders" style="white-space: pre-wrap; max-height: 300px; overflow: auto">{{ JSON.stringify(e.resultado, null, 2) }}</pre>
            </q-card-section>
          </q-expansion-item>
          <q-item v-if="!historial.length"><q-item-section class="text-grey-7">Sin ejecuciones registradas</q-item-section></q-item>
        </q-list>
        <q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Cerrar" /></q-card-actions>
      </q-card>
    </q-dialog>

    <!-- Sucursal -->
    <q-dialog v-model="dialogoSucursal">
      <q-card style="width: 400px; max-width: 95vw">
        <q-card-section class="text-h6">{{ sucursal.id ? 'Editar sucursal' : 'Nueva sucursal' }}</q-card-section>
        <q-card-section class="q-gutter-md">
          <q-input v-model="sucursal.nombre" outlined label="Nombre" maxlength="80" />
          <q-input
            v-if="!sucursal.id"
            v-model="sucursal.codigo"
            outlined
            label="Código (para el CSV)"
            hint="Mayúsculas sin tildes. Vacío = se genera del nombre."
            @update:model-value="(v) => (sucursal.codigo = String(v ?? '').toUpperCase())"
          />
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" />
          <q-btn unelevated no-caps color="primary" label="Guardar" :disable="!sucursal.nombre?.trim()" @click="guardarSucursal" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, reactive, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import useSucursales from 'src/composables/useSucursales'
import { useCatalogosStore } from 'src/stores/catalogos'
import { fechaHora } from 'src/utils/formato'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const catalogos = useCatalogosStore()
const { cargar: recargarSucursalesCompartidas } = useSucursales()
const pestana = ref('configuracion')

// ---------------------------------------------------------------------
// Configuración
// ---------------------------------------------------------------------
const configuracion = ref([])
const borradores = reactive({})
const guardandoClave = ref(null)

const TITULOS = {
  limite_velocidad_kmh: 'Límite de velocidad (km/h)',
  puntos_consecutivos_exceso: 'Puntos seguidos para alertar exceso',
  minutos_entre_alertas_velocidad: 'Minutos entre avisos de voz',
  horas_vigencia_preoperacional: 'Vigencia del preoperacional (horas)',
  horas_cierre_automatico_viaje: 'Cierre automático de rondas (horas)',
  dias_aviso_vencimiento: 'Aviso de vencimiento de documentos (días)',
  km_aviso_mantenimiento: 'Aviso de mantenimiento (km antes)',
  max_fotos_novedad: 'Máximo de fotos de novedad',
  dias_retencion_fotos: 'Días de fotos en Supabase',
  dias_retencion_gps: 'Días de puntos GPS en Supabase',
  dias_retencion_logs: 'Días de logs',
  correos_ti: 'Correos de TI',
  correos_alertas: 'Correos de alertas',
  codigos_turno_sin_servicio: 'Códigos de turno sin servicio (HRO)',
  horas_margen_antes_turno: 'Margen antes del turno (horas)',
  gps_distancia_filtro_m: 'Distancia entre puntos GPS (m)',
  gps_intervalo_envio_s: 'Intervalo de envío GPS (s)',
}
const titulo = (clave) => TITULOS[clave] ?? clave.replace(/_/g, ' ')
const tipoDe = (c) => (typeof c.valor === 'number' ? 'numero' : Array.isArray(c.valor) ? 'lista' : 'texto')
const cambio = (c) => JSON.stringify(borradores[c.clave]) !== JSON.stringify(c.valor)

const cargarConfig = async () => {
  try {
    configuracion.value = (await api.get('/sistema/configuracion')).data
    for (const c of configuracion.value) borradores[c.clave] = Array.isArray(c.valor) ? [...c.valor] : c.valor
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  }
}

const guardarConfig = async (c) => {
  guardandoClave.value = c.clave
  try {
    const { data } = await api.put(`/sistema/configuracion/${c.clave}`, { valor: borradores[c.clave] })
    c.valor = data.valor
    borradores[c.clave] = Array.isArray(data.valor) ? [...data.valor] : data.valor
    $q.notify({ type: 'positive', message: `${titulo(c.clave)} actualizado` })
    catalogos.actualizar({ forzar: true }) // la app y el panel leen parte de esto (límite, GPS...)
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo guardar') })
  } finally {
    guardandoClave.value = null
  }
}

// ---------------------------------------------------------------------
// Jobs
// ---------------------------------------------------------------------
const ESTADO_JOB = { en_ejecucion: 'En ejecución', exitoso: 'Exitoso', fallido: 'Falló' }
const COLOR_JOB = { en_ejecucion: 'primary', exitoso: 'positive', fallido: 'negative' }
const jobs = ref([])
const cargandoJobs = ref(false)

const iconoEstado = (estado) => ({ en_ejecucion: 'autorenew', exitoso: 'check_circle', fallido: 'error' })[estado] ?? 'schedule'
const iconoJob = (j) => (j.ultimaEjecucion ? iconoEstado(j.ultimaEjecucion.estado) : 'schedule')
const colorJob = (j) => (j.ultimaEjecucion ? COLOR_JOB[j.ultimaEjecucion.estado] : 'grey')
const segundos = (e) => {
  const s = Math.round((new Date(e.finalizadoEn) - new Date(e.iniciadoEn)) / 1000)
  return s < 120 ? `${s} s` : `${Math.round(s / 60)} min`
}

// "30 2 * * *" → "Todos los días a las 2:30"
const cronLegible = (cron) => {
  const [min, hora, dia] = cron.split(' ')
  const hhmm = `${hora}:${min.padStart(2, '0')}`
  if (hora === '*') return `Cada hora, al minuto ${min}`
  if (dia !== '*') return `El día ${dia} de cada mes a las ${hhmm}`
  return `Todos los días a las ${hhmm}`
}

const cargarJobs = async () => {
  cargandoJobs.value = true
  try {
    jobs.value = (await api.get('/sistema/jobs')).data
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  } finally {
    cargandoJobs.value = false
  }
}

const ejecutar = (j) => {
  $q.dialog({
    title: 'Ejecutar ahora',
    message: `¿Ejecutar "${j.descripcion}"? Corre en segundo plano; el resultado aparece en el historial.`,
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Ejecutar', color: 'primary' },
  }).onOk(async () => {
    try {
      await api.post(`/sistema/jobs/${j.nombre}/ejecutar`)
      $q.notify({ type: 'info', message: 'Tarea iniciada' })
      setTimeout(cargarJobs, 3000)
    } catch (e) {
      $q.notify({ type: 'negative', message: mensajeDeError(e) })
    }
  })
}

const dialogoHistorial = ref(false)
const jobHistorial = ref(null)
const historial = ref([])
const verHistorial = async (j) => {
  jobHistorial.value = j
  historial.value = []
  dialogoHistorial.value = true
  try {
    historial.value = (await api.get('/analisis/ejecuciones', { params: { nombre: j.nombre, porPagina: 20 } })).data.datos
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  }
}

// ---------------------------------------------------------------------
// Sucursales
// ---------------------------------------------------------------------
const sucursalesTodas = ref([])
const dialogoSucursal = ref(false)
const sucursal = reactive({ id: null, nombre: '', codigo: '' })

const cargarSucursales = async () => {
  try {
    const { data } = await api.get('/sucursales', { params: { incluirInactivas: true } })
    sucursalesTodas.value = Array.isArray(data) ? data : (data.datos ?? [])
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  }
}

const abrirSucursal = (s) => {
  Object.assign(sucursal, s ? { id: s.id, nombre: s.nombre, codigo: s.codigo } : { id: null, nombre: '', codigo: '' })
  dialogoSucursal.value = true
}

const guardarSucursal = async () => {
  try {
    if (sucursal.id) await api.put(`/sucursales/${sucursal.id}`, { nombre: sucursal.nombre.trim() })
    else await api.post('/sucursales', { nombre: sucursal.nombre.trim(), codigo: sucursal.codigo.trim() || undefined })
    dialogoSucursal.value = false
    cargarSucursales()
    recargarSucursalesCompartidas({ forzar: true })
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  }
}

const cambiarSucursal = async (s) => {
  try {
    await api.patch(`/sucursales/${s.id}/${s.activo ? 'desactivar' : 'activar'}`)
    cargarSucursales()
    recargarSucursalesCompartidas({ forzar: true })
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  }
}

// ---------------------------------------------------------------------
// Drive
// ---------------------------------------------------------------------
const drive = ref(null)
const errorDrive = ref(null)
const probandoDrive = ref(false)
const probarDrive = async () => {
  probandoDrive.value = true
  drive.value = null
  errorDrive.value = null
  try {
    drive.value = (await api.get('/sistema/drive/verificar')).data
  } catch (e) {
    errorDrive.value = mensajeDeError(e, 'No se pudo acceder a Drive. Revisa la cuenta de servicio y que la carpeta esté compartida con ella.')
  } finally {
    probandoDrive.value = false
  }
}

watch(pestana, (p) => {
  if (p === 'jobs') cargarJobs()
  if (p === 'sucursales') cargarSucursales()
})
onMounted(cargarConfig)

defineOptions({ name: 'SistemaPage' })
</script>
