<template>
  <q-page class="q-pa-md">
    <div class="text-h6 q-mb-md">Preoperacionales</div>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="row q-col-gutter-sm items-center">
        <div class="col-12 col-lg-auto">
          <FiltroFechas v-model:desde="filtros.desde" v-model:hasta="filtros.hasta" />
        </div>
        <div class="col-12 col-sm-6 col-lg">
          <q-input v-model="filtros.busqueda" dense outlined clearable placeholder="Placa, cédula, nombre o N.°" debounce="400">
            <template #prepend><q-icon name="search" /></template>
          </q-input>
        </div>
        <div class="col-6 col-sm-3 col-lg-2">
          <q-select v-model="filtros.resultado" dense outlined clearable emit-value map-options label="Resultado" :options="opciones(RESULTADOS)" />
        </div>
        <div class="col-6 col-sm-3 col-lg-1">
          <q-select v-model="filtros.tipoVehiculo" dense outlined clearable emit-value map-options label="Tipo" :options="tipos" />
        </div>
        <div class="col-6 col-sm-4 col-lg-2">
          <q-select v-model="filtros.sucursalId" dense outlined clearable emit-value map-options label="Sucursal" :options="sucursales" />
        </div>
        <div class="col-6 col-sm-auto">
          <q-toggle v-model="filtros.conFalla" true-value="true" :false-value="null" label="Solo falla crítica" />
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
      no-data-label="No hay preoperacionales con estos filtros"
      @request="alPedir"
      @row-click="(_, fila) => $router.push(`/admin/preoperacionales/${fila.id}`)"
    >
      <template #body-cell-resultado="{ value, row }">
        <q-td>
          <q-chip dense :color="RESULTADOS[value].color" text-color="white" :label="RESULTADOS[value].texto" />
          <q-icon v-if="row.tieneFallaCritica" name="report" color="negative" size="18px"><q-tooltip>Falla crítica</q-tooltip></q-icon>
          <q-icon v-if="row.archivadoEn" name="cloud_done" color="grey-6" size="18px" class="q-ml-xs"><q-tooltip>Fotos archivadas en Drive</q-tooltip></q-icon>
        </q-td>
      </template>
      <template #body-cell-tipo="{ value }">
        <q-td><q-icon :name="value === 'moto' ? 'two_wheeler' : 'directions_car'" size="20px" color="grey-8" /></q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'src/services/api'
import useTablaServidor, { crearFiltros } from 'src/composables/useTablaServidor'
import FiltroFechas from 'components/admin/FiltroFechas.vue'
import { RESULTADOS, RANGOS, opciones, numero } from 'src/utils/admin'
import { fechaHora } from 'src/utils/formato'

const route = useRoute()
const inicial = route.query.desde ? { desde: route.query.desde, hasta: route.query.hasta } : RANGOS.semana()
const filtros = crearFiltros({
  ...inicial,
  busqueda: route.query.busqueda ?? '',
  resultado: route.query.resultado ?? null,
  tipoVehiculo: null,
  sucursalId: null,
  conFalla: route.query.conFalla ?? null,
})
const { filas, cargando, paginacion, cargar, alPedir } = useTablaServidor('/preoperacionales', filtros)

const tipos = [
  { label: 'Moto', value: 'moto' },
  { label: 'Carro', value: 'carro' },
]
const sucursales = ref([])

const columnas = [
  { name: 'consecutivo', label: 'N.°', field: 'consecutivo', align: 'left' },
  { name: 'fecha', label: 'Fecha', field: 'realizadoEn', format: fechaHora, align: 'left' },
  { name: 'tipo', label: '', field: (r) => r.vehiculo.tipo, align: 'center' },
  { name: 'placa', label: 'Placa', field: (r) => r.vehiculo.placa, align: 'left' },
  { name: 'conductor', label: 'Conductor', field: (r) => r.usuario.nombre, align: 'left' },
  { name: 'cedula', label: 'Cédula', field: (r) => r.usuario.cedula, align: 'left' },
  { name: 'km', label: 'Kilometraje', field: 'kilometraje', format: (v) => numero(v), align: 'right' },
  { name: 'resultado', label: 'Resultado', field: 'resultado', align: 'left' },
]

onMounted(async () => {
  cargar()
  try {
    const { data } = await api.get('/sucursales')
    const lista = Array.isArray(data) ? data : (data.datos ?? [])
    sucursales.value = lista.map((s) => ({ label: s.nombre, value: s.id }))
  } catch {
    // el filtro de sucursal queda vacío
  }
})

defineOptions({ name: 'PreoperacionalesPage' })
</script>
