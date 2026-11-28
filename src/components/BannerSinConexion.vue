<template>
  <q-banner v-if="!red.conectado || auth.modoSinConexion" dense class="bg-orange-8 text-white">
    <template #avatar>
      <q-icon name="cloud_off" />
    </template>
    {{
      red.conectado
        ? 'Reconectando con el servidor...'
        : 'Sin señal. Puedes seguir trabajando: lo que hagas se enviará cuando vuelva la conexión.'
    }}
  </q-banner>
</template>

<script setup>
import { useAuthStore } from 'src/stores/auth'
import { useRedStore } from 'src/stores/red'

const auth = useAuthStore()
const red = useRedStore()

defineOptions({ name: 'BannerSinConexion' })
</script>
