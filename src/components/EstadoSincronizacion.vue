<template>
  <!-- Indicador del encabezado: siempre visible para el conductor -->
  <q-btn flat dense round :to="destino" :aria-label="etiqueta">
    <q-spinner v-if="sincronizacion.sincronizando" color="white" size="22px" />
    <q-icon v-else :name="icono" />
    <q-badge v-if="contador > 0" floating :color="sincronizacion.rechazados.length ? 'negative' : 'orange'">
      {{ contador }}
    </q-badge>
    <q-tooltip>{{ etiqueta }}</q-tooltip>
  </q-btn>
</template>

<script setup>
import { computed } from 'vue'
import { useSincronizacionStore } from 'src/stores/sincronizacion'

defineProps({ destino: { type: String, default: '/app/sincronizacion' } })

const sincronizacion = useSincronizacionStore()

const contador = computed(() => sincronizacion.pendientes.length + sincronizacion.rechazados.length)
const icono = computed(() => {
  if (sincronizacion.rechazados.length) return 'sync_problem'
  if (sincronizacion.pendientes.length) return 'cloud_upload'
  return 'cloud_done'
})
const etiqueta = computed(() => {
  if (sincronizacion.sincronizando) return 'Enviando...'
  if (sincronizacion.rechazados.length) return `${sincronizacion.rechazados.length} registro(s) con problema`
  if (sincronizacion.pendientes.length) return `${sincronizacion.pendientes.length} pendiente(s) por enviar`
  return 'Todo enviado'
})

defineOptions({ name: 'EstadoSincronizacion' })
</script>
