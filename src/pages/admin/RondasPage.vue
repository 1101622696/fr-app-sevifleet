<template>
  <q-page class="q-pa-md">
    <div class="text-h6 q-mb-md">Rondas en moto</div>

    <q-card flat bordered class="q-mb-md">
      <q-card-section class="row q-col-gutter-sm items-center">
        <div class="col-12 col-md-auto">
          <FiltroFechas v-model:desde="filtros.desde" v-model:hasta="filtros.hasta" />
        </div>
        <div class="col-12 col-sm-6 col-md">
          <q-input v-model="filtros.busqueda" dense outlined clearable placeholder="Placa, cédula o nombre" debounce="400">
            <template #prepend><q-icon name="search" /></template>
          </q-input>
        </div>
        <div class="col-12 col-sm-6 col-md-3">
          <q-select v-model="filtros.estado" dense outlined clearable emit-value map-options label="Estado" :options="opciones(ESTADOS_VIAJE)" />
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
      no-data-label="No hay rondas con estos filtros"
      @request="alPedir"
      @row-click="(_, fila) => $router.push(`/admin/rondas/${fila.id}`)"
    >
      <template #body-cell-estado="{ value, row }">
        <q-td>
          <q-chip dense :color="ESTADOS_VIAJE[value].color" text-color="white" :label="ESTADOS_VIAJE[value].texto" />
          <q-icon v-if="row.preoperacional?.tieneFallaCritica" name="report" color="negative" size="18px">
            <q-tooltip>El preoperacional reportó falla crítica</q-tooltip>
          </q-icon>
        </q-td>
      </template>
      <template #body-cell-maxima="{ value }">
        <q-td class="text-right" :class="{ 'text-negative text-weight-bold': value != null && value > limite }">
          {{ value != null ? Math.round(value) : '—' }}
        </q-td>
      </template>
    </q-table>
  </q-page>
</template>

<script setup>
import { onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import useTablaServidor, { crearFiltros } from 'src/composables/useTablaServidor'
import { useCatalogosStore } from 'src/stores/catalogos'
import FiltroFechas from 'components/admin/FiltroFechas.vue'
import { ESTADOS_VIAJE, RANGOS, opciones, numero, duracion } from 'src/utils/admin'
import { fechaHora } from 'src/utils/formato'

const route = useRoute()
const catalogos = useCatalogosStore()
const limite = computed(() => catalogos.configuracion?.limiteVelocidadKmh ?? 60)

const inicial = route.query.desde ? { desde: route.query.desde, hasta: route.query.hasta } : RANGOS.semana()
const filtros = crearFiltros({ ...inicial, busqueda: route.query.busqueda ?? '', estado: route.query.estado ?? null })
const { filas, cargando, paginacion, cargar, alPedir } = useTablaServidor('/viajes', filtros)

const columnas = [
  { name: 'inicio', label: 'Inicio', field: 'horaInicio', format: fechaHora, align: 'left' },
  { name: 'placa', label: 'Placa', field: (r) => r.vehiculo.placa, align: 'left' },
  { name: 'conductor', label: 'Conductor', field: (r) => r.conductor.nombre, align: 'left' },
  { name: 'duracion', label: 'Duración', field: 'duracionMinutos', format: duracion, align: 'right' },
  { name: 'km', label: 'km', field: 'distanciaTotalKm', format: (v) => numero(v, 1), align: 'right' },
  { name: 'maxima', label: 'Máx. km/h', field: 'velocidadMaximaKmh', align: 'right' },
  { name: 'estado', label: 'Estado', field: 'estado', align: 'left' },
]

onMounted(() => cargar())

defineOptions({ name: 'RondasPage' })
</script>
