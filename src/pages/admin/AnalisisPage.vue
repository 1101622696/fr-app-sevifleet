<template>
  <q-page class="q-pa-md">
    <div class="row items-center q-mb-md q-gutter-sm">
      <div class="text-h6 col">Análisis mensual de cumplimiento</div>
      <q-select v-model="mesElegido" dense outlined emit-value map-options label="Mes" style="min-width: 200px" :options="opcionesMes" :loading="cargandoLista" />
      <q-btn outline no-caps color="primary" icon="play_arrow" label="Generar / regenerar" @click="dialogoGenerar = true" />
    </div>

    <q-banner v-if="!cargandoLista && !lista.length" rounded class="bg-grey-2">
      Todavía no hay análisis. Se genera solo el día 2 de cada mes (mes anterior), o con "Generar".
    </q-banner>

    <template v-if="resumen">
      <div class="text-caption text-grey-7 q-mb-sm">
        Generado {{ fechaHora(resumen.generadoEn) }} · cruce por ventana del turno (desde {{ resumen.indicadores?.turnos?.horasMargenAntesTurno ?? 2 }} h antes del inicio hasta el fin)
      </div>

      <div class="row q-col-gutter-md q-mb-md">
        <div class="col-6 col-md-3">
          <TarjetaIndicador titulo="Turnos evaluados" :valor="numero(resumen.totalTurnos)" icono="event" color="primary" />
        </div>
        <div class="col-6 col-md-3">
          <TarjetaIndicador
            titulo="Cumplidos"
            :valor="numero(resumen.totalCumplidos)"
            :detalle="pct(resumen.totalCumplidos)"
            icono="check_circle"
            color="positive"
            @click="filtros.estado = 'cumplido'"
          />
        </div>
        <div class="col-6 col-md-3">
          <TarjetaIndicador
            titulo="Incumplidos (sin preoperacional)"
            :valor="numero(resumen.totalIncumplidos)"
            :detalle="pct(resumen.totalIncumplidos)"
            icono="cancel"
            color="negative"
            @click="filtros.estado = 'incumplido'"
          />
        </div>
        <div class="col-6 col-md-3">
          <TarjetaIndicador
            titulo="Revisar (sin movimiento o sin dato)"
            :valor="numero(resumen.totalRevisar)"
            :detalle="pct(resumen.totalRevisar)"
            icono="help"
            color="orange"
            @click="filtros.estado = 'revisar'"
          />
        </div>
      </div>

      <q-banner v-if="resumen.indicadores?.turnos?.codigosNoReconocidos?.length" rounded class="bg-orange-1 q-mb-md">
        <template #avatar><q-icon name="warning" color="orange-9" /></template>
        HRO trajo códigos de turno que no son horario ni están en la lista de "sin servicio":
        <b>{{ resumen.indicadores.turnos.codigosNoReconocidos.join(', ') }}</b>. Esos días quedaron en "revisar".
        Si no son días de servicio, agrégalos en Sistema › Configuración › códigos de turno sin servicio y regenera el mes.
      </q-banner>

      <div class="row q-col-gutter-md">
        <!-- Por grupo -->
        <div class="col-12 col-lg-4">
          <q-card flat bordered>
            <q-card-section class="text-subtitle1">Por grupo</q-card-section>
            <q-markup-table flat dense separator="horizontal" style="max-height: 520px; overflow-y: auto">
              <thead>
                <tr>
                  <th class="text-left">Grupo</th>
                  <th class="text-right">Turnos</th>
                  <th class="text-right">Incumpl.</th>
                  <th class="text-right">% cumpl.</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="g in resumen.porGrupo"
                  :key="g.grupo"
                  class="cursor-pointer"
                  :class="{ 'bg-blue-1': filtros.grupo === g.grupo }"
                  @click="filtros.grupo = filtros.grupo === g.grupo ? null : g.grupo"
                >
                  <td style="white-space: normal">{{ g.grupo }}</td>
                  <td class="text-right">{{ g.total }}</td>
                  <td class="text-right" :class="{ 'text-negative': g.incumplidos }">{{ g.incumplidos }}</td>
                  <td class="text-right">{{ g.total ? Math.round((g.cumplidos / g.total) * 100) : 0 }} %</td>
                </tr>
              </tbody>
            </q-markup-table>
          </q-card>
        </div>

        <!-- Detalle -->
        <div class="col-12 col-lg-8">
          <q-card flat bordered>
            <q-card-section class="row q-col-gutter-sm items-center">
              <div class="col-12 col-sm">
                <q-input v-model="filtros.busqueda" dense outlined clearable placeholder="Cédula, nombre o placa" debounce="400">
                  <template #prepend><q-icon name="search" /></template>
                </q-input>
              </div>
              <div class="col-6 col-sm-3">
                <q-select v-model="filtros.estado" dense outlined clearable emit-value map-options label="Estado" :options="opcionesEstado" />
              </div>
              <div class="col-6 col-sm-auto">
                <q-btn flat no-caps color="primary" icon="download" label="Excel (CSV)" :loading="exportando" @click="exportar" />
              </div>
              <div v-if="filtros.grupo" class="col-12">
                <q-chip removable color="primary" text-color="white" @remove="filtros.grupo = null">Grupo: {{ filtros.grupo }}</q-chip>
              </div>
            </q-card-section>
            <q-table
              v-model:pagination="paginacion"
              flat
              row-key="id"
              :rows="filas"
              :columns="columnas"
              :loading="cargando"
              :rows-per-page-options="[25, 50, 100, 200]"
              no-data-label="Sin registros con estos filtros"
              @request="alPedir"
            >
              <template #body-cell-persona="{ row }">
                <q-td>
                  <div>{{ row.nombre }}</div>
                  <div class="text-caption text-grey-7">{{ row.cedula }}{{ row.nombrePuesto ? ` · ${row.nombrePuesto}` : '' }}</div>
                </q-td>
              </template>
              <template #body-cell-estado="{ row }">
                <q-td style="white-space: normal; min-width: 200px">
                  <q-chip dense :color="ESTADOS[row.estado].color" text-color="white" :label="ESTADOS[row.estado].texto" />
                  <div v-if="row.observaciones" class="text-caption text-grey-8">{{ row.observaciones }}</div>
                </q-td>
              </template>
              <template #body-cell-preop="{ row }">
                <q-td>
                  <router-link v-if="row.preoperacional" :to="`/admin/preoperacionales/${row.preoperacional.id}`">
                    N.° {{ row.preoperacional.consecutivo }}
                  </router-link>
                  <div v-if="row.vehiculo" class="text-caption text-grey-7">{{ row.vehiculo.placa }}</div>
                </q-td>
              </template>
            </q-table>
          </q-card>
        </div>
      </div>
    </template>

    <!-- Generar -->
    <q-dialog v-model="dialogoGenerar">
      <q-card style="width: 420px; max-width: 95vw">
        <q-card-section class="text-h6">Generar análisis</q-card-section>
        <q-card-section class="q-gutter-md">
          <q-select v-model="mesGenerar" outlined emit-value map-options label="Mes" :options="ultimosMeses" />
          <div class="text-caption text-grey-7">
            Consulta los turnos en HRO y los cruza con preoperacionales, rondas y WebFleet. Puede tardar unos minutos.
            Si el mes ya tenía análisis, se reemplaza. Un mes en curso queda parcial.
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" :disable="generando" />
          <q-btn unelevated no-caps color="primary" label="Generar" :loading="generando" @click="generar" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import useTablaServidor, { crearFiltros } from 'src/composables/useTablaServidor'
import TarjetaIndicador from 'components/admin/TarjetaIndicador.vue'
import { descargar } from 'src/utils/descargas'
import { numero, diaISO } from 'src/utils/admin'
import { fechaHora } from 'src/utils/formato'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
const nombreMes = (a, m) => `${MESES[m - 1]} ${a}`

const ESTADOS = {
  cumplido: { texto: 'Cumplido', color: 'positive' },
  incumplido: { texto: 'Incumplido', color: 'negative' },
  revisar: { texto: 'Revisar', color: 'orange' },
}
const opcionesEstado = Object.entries(ESTADOS).map(([value, e]) => ({ value, label: e.texto }))

// --- Lista de meses generados ---
const lista = ref([])
const cargandoLista = ref(false)
const mesElegido = ref(null) // "2026-10"
const opcionesMes = computed(() => lista.value.map((a) => ({ value: `${a.anio}-${a.mes}`, label: nombreMes(a.anio, a.mes) })))

const cargarLista = async () => {
  cargandoLista.value = true
  try {
    lista.value = (await api.get('/analisis/mensual')).data
    if (!mesElegido.value && lista.value.length) mesElegido.value = `${lista.value[0].anio}-${lista.value[0].mes}`
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  } finally {
    cargandoLista.value = false
  }
}

// --- Mes elegido ---
const resumen = ref(null)
const ruta = () => (mesElegido.value ? `/analisis/mensual/${mesElegido.value.replace('-', '/')}` : null)
const pct = (n) => (resumen.value?.totalTurnos ? `${Math.round((n / resumen.value.totalTurnos) * 1000) / 10} %` : '')

const filtros = crearFiltros({ estado: null, grupo: null, busqueda: '' })
const { filas, cargando, paginacion, cargar, alPedir } = useTablaServidor(() => (ruta() ? `${ruta()}/detalle` : null), filtros, { porPagina: 50 })

const columnas = [
  { name: 'fecha', label: 'Fecha', field: 'fecha', align: 'left' },
  { name: 'persona', label: 'Persona', field: 'nombre', align: 'left' },
  { name: 'turno', label: 'Turno', field: 'turnoTexto', align: 'left' },
  { name: 'grupo', label: 'Grupo', field: 'nombreGrupo', align: 'left' },
  { name: 'estado', label: 'Resultado', field: 'estado', align: 'left' },
  { name: 'preop', label: 'Preoperacional', field: 'preoperacionalId', align: 'left' },
]

watch(mesElegido, async () => {
  resumen.value = null
  if (!ruta()) return
  Object.assign(filtros, { estado: null, grupo: null, busqueda: '' })
  try {
    resumen.value = (await api.get(ruta())).data
    cargar({ pagination: { ...paginacion.value, page: 1 } })
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  }
})

// --- Exportar ---
const exportando = ref(false)
const exportar = async () => {
  exportando.value = true
  try {
    const params = Object.fromEntries(Object.entries(filtros).filter(([, v]) => v))
    await descargar(`${ruta()}/exportar`, { params })
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo exportar') })
  } finally {
    exportando.value = false
  }
}

// --- Generar ---
const dialogoGenerar = ref(false)
const generando = ref(false)
const ultimosMeses = (() => {
  const [a, m] = diaISO().split('-').map(Number)
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(a, m - 1 - i, 1))
    const anio = d.getUTCFullYear()
    const mes = d.getUTCMonth() + 1
    return { value: `${anio}-${mes}`, label: `${nombreMes(anio, mes)}${i === 0 ? ' (en curso)' : ''}` }
  })
})()
const mesGenerar = ref(ultimosMeses[1].value)

const generar = async () => {
  generando.value = true
  const [anio, mes] = mesGenerar.value.split('-').map(Number)
  try {
    const { data } = await api.post('/analisis/mensual', { anio, mes }, { timeout: 10 * 60 * 1000 })
    dialogoGenerar.value = false
    $q.notify({ type: 'positive', message: `Análisis de ${nombreMes(anio, mes)} generado`, caption: data.mesEnCurso ? 'Mes en curso: resultado parcial' : undefined })
    await cargarLista()
    if (mesElegido.value === mesGenerar.value) {
      mesElegido.value = null
      await new Promise((r) => setTimeout(r))
    }
    mesElegido.value = mesGenerar.value
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo generar el análisis'), timeout: 8000 })
  } finally {
    generando.value = false
  }
}

onMounted(cargarLista)

defineOptions({ name: 'AnalisisPage' })
</script>
