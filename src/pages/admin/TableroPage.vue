<template>
  <q-page class="q-pa-md">
    <div class="text-h6">Tablero</div>
    <div class="text-body2 text-grey-7">
      Bienvenido, {{ auth.usuario?.nombre }}. Los indicadores, el mapa en vivo y la administración llegan en el
      bloque 2E.
    </div>
  </q-page>
</template>

<script setup>
import { useAuthStore } from 'src/stores/auth'

const auth = useAuthStore()

defineOptions({ name: 'TableroPage' })
</script>
