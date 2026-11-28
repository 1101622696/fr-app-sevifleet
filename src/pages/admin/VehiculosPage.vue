<template>
  <q-page class="q-pa-md">
    <div class="row items-center q-mb-md q-gutter-sm">
      <div class="text-h6 col">Vehículos</div>
      <q-btn flat no-caps color="primary" icon="event_busy" label="Vencimientos y mantenimientos" to="/admin/vehiculos/reportes" />
      <q-btn flat no-caps color="primary" icon="sync" label="Vincular WebFleet" :loading="sincronizando" @click="sincronizarWebfleet" />
      <q-btn outline no-caps color="primary" icon="upload_file" label="Carga masiva" @click="cargaMasiva = true" />
      <q-btn unelevated no-caps color="primary" icon="add" label="Nuevo" @click="nuevo = true" />
    </div>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="row q-col-gutter-sm items-center">
        <div class="col-12 col-md">
          <q-input v-model="filtros.busqueda" dense outlined clearable placeholder="Placa, marca o modelo" debounce="400">
            <template #prepend><q-icon name="search" /></template>
          </q-input>
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <q-select v-model="filtros.tipo" dense outlined clearable emit-value map-options label="Tipo" :options="TIPOS_VEHICULO" />
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <q-select v-model="filtros.tipoPropiedad" dense outlined clearable emit-value map-options label="Propiedad" :options="PROPIEDADES" />
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <q-select v-model="filtros.sucursalId" dense outlined clearable emit-value map-options label="Sucursal" :options="opcionesSucursal()" />
        </div>
        <div class="col-6 col-sm-3 col-md-2">
          <q-select v-model="filtros.tieneGps" dense outlined clearable emit-value map-options label="GPS" :options="opcionesGps" />
        </div>
        <div class="col-12 col-md-auto">
          <q-btn-toggle v-model="filtros.activo" dense no-caps unelevated toggle-color="primary" color="white" text-color="dark" :options="opcionesActivo" />
        </div>
      </q-card-section>
    </q-card>

    <q-table
      v-model:pagination="paginacion"
      flat
      bordered
      row-key="id"
      :rows="filas"
      :columns="columnas"
      :loading="cargando"
      :rows-per-page-options="[20, 50, 100]"
      no-data-label="No hay vehículos con estos filtros"
      @request="alPedir"
      @row-click="(_, fila) => $router.push(`/admin/vehiculos/${fila.id}`)"
    >
      <template #body-cell-placa="{ row }">
        <q-td>
          <q-icon :name="row.tipo === 'moto' ? 'two_wheeler' : 'directions_car'" color="grey-8" class="q-mr-sm" />
          <b>{{ row.placa }}</b>
          <q-badge v-if="!row.activo" color="grey" label="Inactivo" class="q-ml-sm" />
        </q-td>
      </template>
      <template #body-cell-gps="{ row }">
        <q-td class="text-center">
          <q-icon v-if="row.tieneGpsFisico" :name="row.objectnoWebfleet ? 'gps_fixed' : 'gps_not_fixed'" :color="row.objectnoWebfleet ? 'positive' : 'orange'">
            <q-tooltip>{{ row.objectnoWebfleet ? 'Vinculado a WebFleet' : 'Tiene GPS pero no está vinculado a WebFleet' }}</q-tooltip>
          </q-icon>
          <q-icon v-else-if="row.tipo === 'moto'" name="smartphone" color="grey-7"><q-tooltip>Ronda por la app</q-tooltip></q-icon>
        </q-td>
      </template>
      <template #body-cell-documentos="{ row }">
        <q-td>
          <q-icon
            v-for="(nombre, tipo) in DOCUMENTOS"
            :key="tipo"
            :name="ESTADOS_DOCUMENTO[row.documentos[tipo].estado].icono"
            :color="ESTADOS_DOCUMENTO[row.documentos[tipo].estado].color"
            size="20px"
            class="q-mr-xs"
          >
            <q-tooltip>{{ nombre }}: {{ ESTADOS_DOCUMENTO[row.documentos[tipo].estado].texto }}{{ row.documentos[tipo].vence ? ` (${row.documentos[tipo].vence})` : '' }}</q-tooltip>
          </q-icon>
        </q-td>
      </template>
      <template #body-cell-mantenimiento="{ row }">
        <q-td>
          <q-chip dense :color="ESTADOS_MANTENIMIENTO[row.mantenimiento.estado].color" text-color="white" :label="ESTADOS_MANTENIMIENTO[row.mantenimiento.estado].texto" />
          <span v-if="row.mantenimiento.kmRestantes != null" class="text-caption text-grey-7">{{ numero(row.mantenimiento.kmRestantes) }} km</span>
        </q-td>
      </template>
    </q-table>

    <DialogoVehiculo v-model="nuevo" @guardado="(v) => $router.push(`/admin/vehiculos/${v.id}`)" />
    <DialogoCargaMasiva v-model="cargaMasiva" @terminado="cargar()" />

    <!-- Resultado WebFleet -->
    <q-dialog v-model="dialogoWebfleet">
      <q-card v-if="resultadoWebfleet" style="width: 520px; max-width: 95vw">
        <q-card-section class="text-h6">Vinculación con WebFleet</q-card-section>
        <q-card-section class="q-pt-none">
          <div>{{ resultadoWebfleet.objetosWebfleet }} objetos en WebFleet · {{ resultadoWebfleet.vinculados }} vinculados ahora · {{ resultadoWebfleet.sinCambios }} sin cambios</div>
          <template v-for="bloque in bloquesWebfleet" :key="bloque.clave">
            <div v-if="resultadoWebfleet[bloque.clave]?.length" class="q-mt-md">
              <div class="text-subtitle2">{{ bloque.titulo }} ({{ resultadoWebfleet[bloque.clave].length }})</div>
              <div class="text-caption text-grey-7">{{ bloque.ayuda }}</div>
              <div class="q-mt-xs">
                <q-chip v-for="p in resultadoWebfleet[bloque.clave]" :key="p.placa ?? p" dense>{{ p.placa ?? p }}</q-chip>
              </div>
            </div>
          </template>
        </q-card-section>
        <q-card-actions align="right"><q-btn v-close-popup flat no-caps label="Cerrar" /></q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import useTablaServidor, { crearFiltros } from 'src/composables/useTablaServidor'
import useSucursales from 'src/composables/useSucursales'
import DialogoVehiculo from 'components/admin/DialogoVehiculo.vue'
import DialogoCargaMasiva from 'components/admin/DialogoCargaMasiva.vue'
import { DOCUMENTOS, ESTADOS_DOCUMENTO, ESTADOS_MANTENIMIENTO, TIPOS_VEHICULO, PROPIEDADES } from 'src/utils/vehiculos'
import { numero } from 'src/utils/admin'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const { cargar: cargarSucursales, opciones: opcionesSucursal } = useSucursales()

const filtros = crearFiltros({ busqueda: '', tipo: null, tipoPropiedad: null, sucursalId: null, tieneGps: null, activo: 'true' })
const { filas, cargando, paginacion, cargar, alPedir } = useTablaServidor('/vehiculos', filtros)

const opcionesGps = [
  { label: 'Con GPS físico', value: 'true' },
  { label: 'Sin GPS físico', value: 'false' },
]
const opcionesActivo = [
  { label: 'Activos', value: 'true' },
  { label: 'Inactivos', value: 'false' },
  { label: 'Todos', value: 'todos' },
]

const columnas = [
  { name: 'placa', label: 'Placa', field: 'placa', align: 'left' },
  { name: 'marca', label: 'Marca / modelo', field: (r) => [r.marca, r.modelo].filter(Boolean).join(' ') || '—', align: 'left' },
  { name: 'propiedad', label: 'Propiedad', field: 'tipoPropiedad', format: (v) => (v === 'empresa' ? 'Empresa' : 'Personal'), align: 'left' },
  { name: 'sucursal', label: 'Sucursal', field: (r) => r.sucursal?.nombre ?? '—', align: 'left' },
  { name: 'gps', label: 'GPS', field: 'tieneGpsFisico', align: 'center' },
  { name: 'documentos', label: 'SOAT · Tecno · Póliza', field: 'documentos', align: 'left' },
  { name: 'mantenimiento', label: 'Mantenimiento', field: 'mantenimiento', align: 'left' },
]

const nuevo = ref(false)
const cargaMasiva = ref(false)

// --- WebFleet ---
const sincronizando = ref(false)
const dialogoWebfleet = ref(false)
const resultadoWebfleet = ref(null)
const bloquesWebfleet = [
  { clave: 'sinVehiculoEnSistema', titulo: 'En WebFleet pero no en el sistema', ayuda: 'Créalos (uno a uno o por carga masiva) y vuelve a vincular.' },
  { clave: 'gpsSinObjetoEnWebfleet', titulo: 'Marcados con GPS pero no están en WebFleet', ayuda: 'Revisa la placa o quita la marca de GPS físico.' },
  { clave: 'placasRepetidasEnWebfleet', titulo: 'Placas repetidas en WebFleet', ayuda: 'Corrígelas en WebFleet.' },
]

const sincronizarWebfleet = async () => {
  sincronizando.value = true
  try {
    const { data } = await api.post('/webfleet/sincronizar-vehiculos')
    resultadoWebfleet.value = data
    dialogoWebfleet.value = true
    cargar()
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo consultar WebFleet') })
  } finally {
    sincronizando.value = false
  }
}

onMounted(() => {
  cargarSucursales()
  cargar()
})

defineOptions({ name: 'VehiculosPage' })
</script>
