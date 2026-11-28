<template>
  <!-- Vista pensada para el celular: encabezado simple y pestañas abajo -->
  <q-layout view="hHh lpR fFf">
    <q-header elevated class="bg-primary text-white" style="padding-top: env(safe-area-inset-top)">
      <q-toolbar>
        <q-toolbar-title>
          <div class="text-subtitle1 text-weight-medium">Preoperacionales</div>
          <div class="text-caption ellipsis">{{ auth.usuario?.nombre }}</div>
        </q-toolbar-title>
        <EstadoSincronizacion />
        <q-btn
          v-if="auth.esAdmin"
          flat
          round
          dense
          icon="dashboard"
          to="/admin"
          aria-label="Ir al panel de administración"
        />
      </q-toolbar>
      <BannerSinConexion />
    </q-header>

    <q-page-container class="bg-grey-1">
      <router-view />
    </q-page-container>

    <q-footer bordered class="bg-white text-grey-8" style="padding-bottom: env(safe-area-inset-bottom)">
      <q-tabs dense no-caps active-color="primary" indicator-color="transparent" class="text-grey-7">
        <q-route-tab to="/app" exact icon="home" label="Inicio" />
        <q-route-tab to="/app/historial" icon="history" label="Historial" />
        <q-route-tab to="/app/perfil" icon="person" label="Perfil" />
      </q-tabs>
    </q-footer>
  </q-layout>
</template>

<script setup>
import { onMounted } from 'vue'
import { useAuthStore } from 'src/stores/auth'
import BannerSinConexion from 'components/BannerSinConexion.vue'
import EstadoSincronizacion from 'components/EstadoSincronizacion.vue'
import usePush from 'src/composables/usePush'

const auth = useAuthStore()
const { iniciarPush } = usePush()

onMounted(() => {
  iniciarPush()
})

defineOptions({ name: 'ConductorLayout' })
</script>
