<template>
  <q-page class="q-pa-md">
    <q-btn flat dense no-caps icon="arrow_back" label="Vehículos" class="q-mb-sm" to="/admin/vehiculos" />
    <div class="text-h6 q-mb-md">Vencimientos y mantenimientos</div>

    <q-tabs v-model="pestana" dense align="left" active-color="primary" indicator-color="primary" no-caps class="q-mb-md">
      <q-tab name="documentos" icon="description" label="Documentos" />
      <q-tab name="mantenimientos" icon="build" label="Mantenimientos" />
    </q-tabs>

    <!-- Documentos -->
    <template v-if="pestana === 'documentos'">
      <div class="row items-center q-gutter-md q-mb-md">
        <q-input v-model.number="dias" dense outlined type="number" min="1" label="Ventana (días)" style="width: 140px" debounce="500" />
        <template v-if="docs">
          <q-chip color="negative" text-color="white">{{ docs.resumen.vencidos }} vencidos</q-chip>
          <q-chip color="orange" text-color="white">{{ docs.resumen.porVencer }} por vencer en {{ docs.diasAviso }} días</q-chip>
          <span class="text-caption text-grey-7">
            Sin fecha cargada: SOAT {{ docs.resumen.vehiculosSinFecha.soat }} · Tecno {{ docs.resumen.vehiculosSinFecha.tecnomecanica }} · Póliza {{ docs.resumen.vehiculosSinFecha.poliza }}
          </span>
        </template>
      </div>
      <q-table
        flat
        bordered
        :rows="docs?.datos ?? []"
        :columns="columnasDocs"
        :loading="cargando"
        :row-key="(r) => `${r.vehiculoId}-${r.documento}`"
        :pagination="{ rowsPerPage: 50 }"
        no-data-label="Nada vencido ni por vencer"
        @row-click="(_, r) => $router.push(`/admin/vehiculos/${r.vehiculoId}`)"
      >
        <template #body-cell-estado="{ row }">
          <q-td>
            <q-chip dense :color="ESTADOS_DOCUMENTO[row.estado].color" text-color="white" :label="ESTADOS_DOCUMENTO[row.estado].texto" />
            <span class="text-caption">{{ row.diasRestantes < 0 ? `hace ${-row.diasRestantes} días` : `en ${row.diasRestantes} días` }}</span>
          </q-td>
        </template>
      </q-table>
    </template>

    <!-- Mantenimientos -->
    <template v-else>
      <div class="row items-center q-gutter-md q-mb-md">
        <q-btn-toggle v-model="estadoMant" dense no-caps unelevated toggle-color="primary" color="white" text-color="dark" :options="opcionesMant" />
        <span v-if="mant?.resumen" class="text-caption text-grey-7">
          {{ mant.resumen.vencidos }} vencidos · {{ mant.resumen.proximos }} próximos
          <template v-if="mant.resumen.vehiculosSinConfigurar != null"> · {{ mant.resumen.vehiculosSinConfigurar }} sin km de mantenimiento configurado</template>
        </span>
      </div>
      <q-table
        flat
        bordered
        :rows="mant?.datos ?? []"
        :columns="columnasMant"
        :loading="cargando"
        row-key="vehiculoId"
        :pagination="{ rowsPerPage: 50 }"
        no-data-label="Sin vehículos en este estado"
        @row-click="(_, r) => $router.push(`/admin/vehiculos/${r.vehiculoId}`)"
      >
        <template #body-cell-estado="{ row }">
          <q-td><q-chip dense :color="ESTADOS_MANTENIMIENTO[row.estado].color" text-color="white" :label="ESTADOS_MANTENIMIENTO[row.estado].texto" /></q-td>
        </template>
      </q-table>
    </template>
  </q-page>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { DOCUMENTOS, ESTADOS_DOCUMENTO, ESTADOS_MANTENIMIENTO } from 'src/utils/vehiculos'
import { numero } from 'src/utils/admin'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const pestana = ref('documentos')
const cargando = ref(false)

const dias = ref(null)
const docs = ref(null)
const estadoMant = ref('pendientes')
const mant = ref(null)

const opcionesMant = [
  { label: 'Vencidos y próximos', value: 'pendientes' },
  { label: 'Vencidos', value: 'vencido' },
  { label: 'Próximos', value: 'proximo' },
  { label: 'Al día', value: 'al_dia' },
]

const columnasDocs = [
  { name: 'placa', label: 'Placa', field: 'placa', align: 'left' },
  { name: 'tipo', label: 'Tipo', field: 'tipo', format: (v) => (v === 'moto' ? 'Moto' : 'Carro'), align: 'left' },
  { name: 'sucursal', label: 'Sucursal', field: (r) => r.sucursal?.nombre ?? '—', align: 'left' },
  { name: 'documento', label: 'Documento', field: 'documento', format: (v) => DOCUMENTOS[v], align: 'left' },
  { name: 'vence', label: 'Vence', field: 'vence', align: 'left' },
  { name: 'estado', label: 'Estado', field: 'estado', align: 'left' },
]

const columnasMant = [
  { name: 'placa', label: 'Placa', field: 'placa', align: 'left' },
  { name: 'sucursal', label: 'Sucursal', field: (r) => r.sucursal?.nombre ?? '—', align: 'left' },
  { name: 'ultimo', label: 'Último km', field: 'ultimoKm', format: (v) => numero(v), align: 'right' },
  { name: 'proximo', label: 'Próximo', field: 'kmProximo', format: (v) => numero(v), align: 'right' },
  { name: 'faltan', label: 'Faltan', field: 'kmRestantes', format: (v) => (v == null ? '—' : `${numero(v)} km`), align: 'right' },
  { name: 'estado', label: 'Estado', field: 'estado', align: 'left' },
]

const cargarDocs = async () => {
  cargando.value = true
  try {
    docs.value = (await api.get('/vehiculos/reportes/vencimientos', { params: dias.value ? { dias: dias.value } : {} })).data
    dias.value ??= docs.value.diasAviso
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  } finally {
    cargando.value = false
  }
}

const cargarMant = async () => {
  cargando.value = true
  try {
    const params = estadoMant.value === 'pendientes' ? {} : { estado: estadoMant.value }
    const { data } = await api.get('/vehiculos/reportes/mantenimientos', { params })
    if (estadoMant.value === 'pendientes') data.datos = data.datos.filter((f) => ['vencido', 'proximo'].includes(f.estado))
    mant.value = data
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  } finally {
    cargando.value = false
  }
}

watch(dias, (n, anterior) => anterior != null && n > 0 && cargarDocs())
watch(estadoMant, cargarMant)
watch(pestana, (p) => (p === 'documentos' ? !docs.value && cargarDocs() : !mant.value && cargarMant()))
onMounted(cargarDocs)

defineOptions({ name: 'ReportesVehiculosPage' })
</script>
