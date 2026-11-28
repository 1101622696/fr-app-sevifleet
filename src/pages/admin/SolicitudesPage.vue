<template>
  <q-page class="q-pa-md">
    <div class="text-h6 q-mb-md">Solicitudes de vehículo</div>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="row q-col-gutter-sm items-center">
        <div class="col-12 col-md-auto">
          <q-btn-toggle v-model="filtros.estado" no-caps unelevated toggle-color="primary" color="white" text-color="dark" :options="opcionesEstado" />
        </div>
        <div class="col-12 col-md-auto">
          <FiltroFechas v-model:desde="filtros.desde" v-model:hasta="filtros.hasta" :atajos="false" />
        </div>
        <div class="col text-caption text-grey-7">Las fechas filtran por el día en que se necesita el vehículo.</div>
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
      no-data-label="No hay solicitudes con estos filtros"
      @request="alPedir"
    >
      <template #body-cell-cuando="{ row }">
        <q-td>
          <div :class="{ 'text-negative': row.estado === 'pendiente' && vencida(row) }">{{ fechaHora(row.fechaRequerida) }}</div>
          <div class="text-caption text-grey-7">Pedida {{ tiempoRelativo(row.createdAt) }}</div>
        </q-td>
      </template>
      <template #body-cell-detalle="{ row }">
        <q-td style="white-space: normal; min-width: 240px">
          <div class="text-weight-medium">{{ row.destino }}</div>
          <div class="text-caption text-grey-8">{{ row.motivo }}</div>
          <div v-if="row.motivoRechazo" class="text-caption text-negative">Rechazo: {{ row.motivoRechazo }}</div>
          <div v-if="row.respondidaPor" class="text-caption text-grey-7">Respondió {{ row.respondidaPor.nombre }} · {{ fechaHora(row.respondidaEn) }}</div>
        </q-td>
      </template>
      <template #body-cell-estado="{ row }">
        <q-td>
          <q-chip dense :color="ESTADOS[row.estado].color" text-color="white" :label="ESTADOS[row.estado].texto" />
          <div v-if="row.vehiculoAsignado" class="text-caption">{{ row.vehiculoAsignado.placa }}</div>
        </q-td>
      </template>
      <template #body-cell-acciones="{ row }">
        <q-td class="text-right" style="white-space: nowrap">
          <template v-if="row.estado === 'pendiente'">
            <q-btn flat dense no-caps color="negative" label="Rechazar" @click="rechazar(row)" />
            <q-btn unelevated dense no-caps color="positive" label="Aprobar" class="q-ml-xs" @click="abrirAprobar(row)" />
          </template>
        </q-td>
      </template>
    </q-table>

    <!-- Aprobar: asignar vehículo -->
    <q-dialog v-model="dialogo">
      <q-card style="width: 460px; max-width: 95vw">
        <q-card-section>
          <div class="text-h6">Asignar vehículo</div>
          <div class="text-body2 text-grey-8">
            {{ actual?.usuarioSolicitante.nombre }} · {{ actual?.destino }} · {{ fechaHora(actual?.fechaRequerida) }}
          </div>
        </q-card-section>
        <q-card-section>
          <q-select
            v-model="vehiculoId"
            outlined
            use-input
            emit-value
            map-options
            input-debounce="300"
            label="Vehículo (escribe la placa)"
            :options="vehiculos"
            :loading="buscando"
            @filter="buscarVehiculos"
          >
            <template #no-option><q-item><q-item-section class="text-grey">Sin resultados</q-item-section></q-item></template>
          </q-select>
          <div class="text-caption text-grey-7 q-mt-sm">Se avisará al solicitante por notificación y correo.</div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" />
          <q-btn unelevated no-caps color="positive" label="Aprobar" :disable="!vehiculoId" :loading="guardando" @click="aprobar" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import useTablaServidor, { crearFiltros } from 'src/composables/useTablaServidor'
import FiltroFechas from 'components/admin/FiltroFechas.vue'
import { fechaHora, tiempoRelativo } from 'src/utils/formato'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()

const ESTADOS = {
  pendiente: { texto: 'Pendiente', color: 'orange' },
  aprobada: { texto: 'Aprobada', color: 'positive' },
  rechazada: { texto: 'Rechazada', color: 'negative' },
  completada: { texto: 'Completada', color: 'primary' },
  cancelada: { texto: 'Cancelada', color: 'grey' },
}
const opcionesEstado = [
  { label: 'Pendientes', value: 'pendiente' },
  { label: 'Aprobadas', value: 'aprobada' },
  { label: 'Completadas', value: 'completada' },
  { label: 'Rechazadas', value: 'rechazada' },
  { label: 'Todas', value: 'todas' },
]

const filtros = crearFiltros({ estado: 'pendiente', desde: '', hasta: '' })
const { filas, cargando, paginacion, cargar, alPedir } = useTablaServidor('/solicitudes', filtros)

const columnas = [
  { name: 'cuando', label: 'Para cuándo', field: 'fechaRequerida', align: 'left' },
  { name: 'solicitante', label: 'Solicitante', field: (r) => r.usuarioSolicitante.nombre, align: 'left' },
  { name: 'detalle', label: 'Destino y motivo', field: 'destino', align: 'left' },
  { name: 'estado', label: 'Estado', field: 'estado', align: 'left' },
  { name: 'acciones', label: '', field: 'id' },
]

const vencida = (s) => new Date(s.fechaRequerida) < new Date()

// --- Aprobar ---
const dialogo = ref(false)
const actual = ref(null)
const vehiculoId = ref(null)
const vehiculos = ref([])
const buscando = ref(false)
const guardando = ref(false)

const buscarVehiculos = async (texto, actualizar) => {
  buscando.value = true
  try {
    const { data } = await api.get('/vehiculos', { params: { tipo: 'carro', busqueda: texto || undefined, porPagina: 50 } })
    actualizar(() => {
      vehiculos.value = data.datos.map((v) => ({
        label: `${v.placa}${v.marca ? ` · ${v.marca} ${v.modelo ?? ''}` : ''}${v.sucursal ? ` · ${v.sucursal.nombre}` : ''}`,
        value: v.id,
      }))
    })
  } catch {
    actualizar(() => (vehiculos.value = []))
  } finally {
    buscando.value = false
  }
}

const abrirAprobar = (s) => {
  actual.value = s
  vehiculoId.value = s.vehiculoAsignado?.id ?? null
  vehiculos.value = s.vehiculoAsignado ? [{ label: s.vehiculoAsignado.placa, value: s.vehiculoAsignado.id }] : []
  dialogo.value = true
}

const aprobar = async () => {
  guardando.value = true
  try {
    await api.patch(`/solicitudes/${actual.value.id}/aprobar`, { vehiculoAsignadoId: vehiculoId.value })
    dialogo.value = false
    $q.notify({ type: 'positive', message: 'Solicitud aprobada y notificada' })
    cargar()
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo aprobar') })
  } finally {
    guardando.value = false
  }
}

const rechazar = (s) => {
  $q.dialog({
    title: 'Rechazar solicitud',
    message: `Motivo para ${s.usuarioSolicitante.nombre} (opcional):`,
    prompt: { model: '', type: 'textarea', maxlength: 500 },
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Rechazar', color: 'negative' },
  }).onOk(async (motivo) => {
    try {
      await api.patch(`/solicitudes/${s.id}/rechazar`, { motivoRechazo: motivo?.trim() || null })
      $q.notify({ type: 'positive', message: 'Solicitud rechazada' })
      cargar()
    } catch (e) {
      $q.notify({ type: 'negative', message: mensajeDeError(e) })
    }
  })
}

onMounted(() => cargar())

defineOptions({ name: 'SolicitudesAdminPage' })
</script>
