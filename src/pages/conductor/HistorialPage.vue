<template>
  <q-page class="q-pa-md">
    <div style="max-width: 640px; margin: 0 auto" class="column q-gutter-md">
      <q-btn unelevated no-caps color="primary" icon="fact_check" label="Hacer preoperacional" to="/app/preoperacional" />

      <!-- En el celular, todavía sin enviar -->
      <q-card v-if="enCola.length" flat bordered>
        <q-card-section class="text-subtitle2">Sin enviar</q-card-section>
        <q-list separator>
          <q-item v-for="item in enCola" :key="item.id" clickable to="/app/sincronizacion">
            <q-item-section avatar>
              <q-icon :name="item.estado === 'rechazado' ? 'sync_problem' : 'cloud_upload'" :color="item.estado === 'rechazado' ? 'negative' : 'orange'" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ item.payload._resumen?.placa }}</q-item-label>
              <q-item-label caption>{{ fechaHora(item.payload._resumen?.realizadoEn ?? item.creadoEn) }}</q-item-label>
              <q-item-label v-if="item.ultimoError" caption :class="item.estado === 'rechazado' ? 'text-negative' : 'text-orange-9'">
                {{ item.ultimoError }}
              </q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-chip dense :color="item.estado === 'rechazado' ? 'negative' : 'orange'" text-color="white"
                :label="item.estado === 'rechazado' ? 'Con problema' : item.estado === 'enviando' ? 'Enviando' : 'Pendiente'" />
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>

      <!-- Ya registrados en el sistema -->
      <q-card flat bordered>
        <q-card-section class="row items-center">
          <div class="text-subtitle2 col">Enviados</div>
          <q-btn flat dense round icon="refresh" :loading="cargando" :disable="!red.conectado" @click="cargar(true)" />
        </q-card-section>

        <q-banner v-if="!red.conectado && !lista.length" class="bg-grey-2">
          Sin señal: conéctate para ver tus preoperacionales enviados.
        </q-banner>

        <q-list separator>
          <q-item v-for="p in lista" :key="p.id" clickable :to="`/app/preoperacionales/${p.id}`">
            <q-item-section avatar>
              <q-icon :name="RESULTADOS[p.resultado].icono" :color="RESULTADOS[p.resultado].color" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ p.vehiculo.placa }} · N.° {{ p.consecutivo }}</q-item-label>
              <q-item-label caption>{{ fechaHora(p.realizadoEn) }} · {{ RESULTADOS[p.resultado].texto }}</q-item-label>
            </q-item-section>
            <q-item-section side><q-icon name="chevron_right" /></q-item-section>
          </q-item>
        </q-list>

        <q-card-section v-if="hayMas" class="text-center">
          <q-btn flat no-caps color="primary" label="Ver más" :loading="cargando" @click="cargar()" />
        </q-card-section>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { api } from 'src/services/api'
import { useRedStore } from 'src/stores/red'
import { useSincronizacionStore } from 'src/stores/sincronizacion'
import { RESULTADOS } from 'src/utils/preoperacional'
import { fechaHora } from 'src/utils/formato'

const red = useRedStore()
const sincronizacion = useSincronizacionStore()

const enCola = computed(() =>
  [...sincronizacion.rechazados, ...sincronizacion.pendientes].filter((i) => i.tipo === 'preoperacional'),
)

const lista = ref([])
const pagina = ref(0)
const totalPaginas = ref(1)
const cargando = ref(false)
const hayMas = computed(() => pagina.value < totalPaginas.value)

const cargar = async (reiniciar = false) => {
  if (!red.conectado) return
  cargando.value = true
  try {
    const siguiente = reiniciar ? 1 : pagina.value + 1
    const { data } = await api.get('/preoperacionales/mios', { params: { pagina: siguiente, porPagina: 20 } })
    lista.value = reiniciar ? data.datos : [...lista.value, ...data.datos]
    pagina.value = data.pagina
    totalPaginas.value = data.totalPaginas
  } catch {
    // sin señal o error: se queda lo que había
  } finally {
    cargando.value = false
  }
}

onMounted(() => cargar(true))

// Cuando se envía un pendiente, se refresca la lista de enviados
watch(
  () => enCola.value.length,
  (actual, anterior) => {
    if (actual < anterior) cargar(true)
  },
)

defineOptions({ name: 'HistorialPage' })
</script>
