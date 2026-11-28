<template>
  <q-page class="q-pa-md">
    <div style="max-width: 720px; margin: 0 auto">
      <q-btn flat dense no-caps icon="arrow_back" label="Volver" class="q-mb-sm" @click="$router.back()" />

      <div v-if="cargando" class="flex flex-center q-pa-xl"><q-spinner size="40px" color="primary" /></div>

      <q-banner v-else-if="error" rounded class="bg-red-1 text-negative">
        {{ error }}
        <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
      </q-banner>

      <DetallePreoperacional v-else-if="preoperacional" :preoperacional="preoperacional" />
    </div>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { api } from 'src/services/api'
import DetallePreoperacional from 'components/DetallePreoperacional.vue'
import { mensajeDeError } from 'src/utils/errores'

const route = useRoute()
const preoperacional = ref(null)
const cargando = ref(true)
const error = ref(null)

const cargar = async () => {
  cargando.value = true
  error.value = null
  try {
    const { data } = await api.get(`/preoperacionales/${route.params.id}`)
    preoperacional.value = data
  } catch (e) {
    error.value = mensajeDeError(e, 'No se pudo cargar el preoperacional')
  } finally {
    cargando.value = false
  }
}

onMounted(cargar)

defineOptions({ name: 'PreoperacionalDetallePage' })
</script>
