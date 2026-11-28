<template>
  <div class="fullscreen bg-primary text-white text-center q-pa-md flex flex-center">
    <div>
      <div style="font-size: 25vh; line-height: 1">404</div>
      <div class="text-h5 q-mt-md" style="opacity: 0.6">Esta página no existe</div>
      <q-btn class="q-mt-xl" color="white" text-color="primary" unelevated no-caps to="/" label="Ir al inicio" />
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'ErrorNotFound' })
</script>
