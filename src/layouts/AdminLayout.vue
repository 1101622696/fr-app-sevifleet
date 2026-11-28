<template>
  <q-layout view="hHh LpR fFf">
    <q-header elevated class="bg-primary text-white" style="padding-top: env(safe-area-inset-top)">
      <q-toolbar>
        <q-btn flat round dense icon="menu" aria-label="Menú" @click="menuAbierto = !menuAbierto" />
        <q-toolbar-title>Preoperacionales · Administración</q-toolbar-title>
        <div class="gt-xs q-mr-md text-caption">{{ auth.usuario?.nombre }}</div>
        <q-btn flat round dense icon="logout" aria-label="Cerrar sesión" @click="confirmarSalida" />
      </q-toolbar>
      <BannerSinConexion />
    </q-header>

    <q-drawer v-model="menuAbierto" show-if-above bordered :width="250">
      <q-list padding>
        <template v-for="grupo in menu" :key="grupo.titulo">
          <q-item-label header>{{ grupo.titulo }}</q-item-label>
          <q-item
            v-for="item in grupo.items"
            :key="item.to"
            v-ripple
            clickable
            :to="item.to"
            :exact="item.to === '/admin'"
            active-class="text-primary bg-blue-1"
          >
            <q-item-section avatar><q-icon :name="item.icono" /></q-item-section>
            <q-item-section>{{ item.titulo }}</q-item-section>
            <q-item-section v-if="item.contador && item.contador()" side>
              <q-badge color="negative" :label="item.contador()" />
            </q-item-section>
          </q-item>
        </template>
      </q-list>
    </q-drawer>

    <q-page-container class="bg-grey-1">
      <router-view />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'
import BannerSinConexion from 'components/BannerSinConexion.vue'
import usePush from 'src/composables/usePush'
import { useAlertasStore } from 'src/stores/alertas'

const $q = useQuasar()
const router = useRouter()
const auth = useAuthStore()
const { iniciarPush } = usePush()
const alertas = useAlertasStore()
const menuAbierto = ref(false)

const menu = [
  {
    titulo: 'Operación',
    items: [
      { titulo: 'Tablero', icono: 'insights', to: '/admin' },
      { titulo: 'Mapa en vivo', icono: 'map', to: '/admin/mapa' },
      { titulo: 'Alertas', icono: 'notifications_active', to: '/admin/alertas', contador: () => alertas.totalPendientes },
    ],
  },
  {
    titulo: 'Registros',
    items: [
      { titulo: 'Preoperacionales', icono: 'fact_check', to: '/admin/preoperacionales' },
      { titulo: 'Rondas en moto', icono: 'route', to: '/admin/rondas' },
      { titulo: 'Solicitudes', icono: 'assignment', to: '/admin/solicitudes' },
      { titulo: 'Análisis mensual', icono: 'query_stats', to: '/admin/analisis' },
    ],
  },
  {
    titulo: 'Administración',
    items: [
      { titulo: 'Vehículos', icono: 'directions_car', to: '/admin/vehiculos' },
      { titulo: 'Usuarios', icono: 'group', to: '/admin/usuarios' },
      { titulo: 'Sistema', icono: 'settings', to: '/admin/sistema' },
    ],
  },
  {
    titulo: 'Mi cuenta',
    items: [
      { titulo: 'Vista de conductor', icono: 'smartphone', to: '/app' },
      { titulo: 'Mi perfil', icono: 'person', to: '/admin/perfil' },
    ],
  },
]

const confirmarSalida = () => {
  $q.dialog({
    title: 'Cerrar sesión',
    message: '¿Quieres cerrar tu sesión?',
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Cerrar sesión', color: 'negative' },
  }).onOk(async () => {
    await auth.logout()
    router.replace('/login')
  })
}

// Contador de alertas pendientes del menú
let temporizador = null
onMounted(() => {
  iniciarPush()
  alertas.cargarResumen()
  temporizador = setInterval(() => document.visibilityState === 'visible' && alertas.cargarResumen(), 60 * 1000)
})
onBeforeUnmount(() => clearInterval(temporizador))

defineOptions({ name: 'AdminLayout' })
</script>
