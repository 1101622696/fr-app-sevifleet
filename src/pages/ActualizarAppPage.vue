<template>
  <q-layout view="hHh lpR fFf">
    <q-page-container>
      <q-page class="flex flex-center q-pa-lg">
        <div class="text-center" style="max-width: 420px">
          <q-icon name="system_update" color="primary" size="72px" />
          <div class="text-h6 q-mt-md">Actualiza la app</div>
          <div class="text-body1 text-grey-8 q-mt-sm">
            Esta versión ya no funciona. Instala la versión <b>{{ info.versionMinima ?? 'más reciente' }}</b> o superior para seguir.
          </div>
          <div class="text-caption text-grey-7 q-mt-sm">Versión instalada: {{ version ?? '—' }}</div>

          <q-banner rounded class="bg-green-1 text-left q-mt-lg">
            <template #avatar><q-icon name="cloud_done" color="positive" /></template>
            Lo que tengas pendiente por enviar (preoperacionales, rondas) <b>no se pierde</b>: se envía después de actualizar.
            No desinstales la app; instala la nueva encima.
          </q-banner>

          <q-btn
            v-if="info.urlDescarga"
            unelevated
            no-caps
            size="lg"
            color="primary"
            icon="download"
            label="Descargar actualización"
            class="full-width q-mt-lg"
            @click="abrir"
          />
          <div v-else class="text-body2 q-mt-lg">Pide el archivo de instalación al área de TI.</div>

          <q-btn flat no-caps color="primary" label="Ya actualicé, reintentar" class="q-mt-md" :loading="revisando" @click="reintentar" />
        </div>
      </q-page>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { reactive, ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { api } from 'src/services/api'
import { useAuthStore } from 'src/stores/auth'
import { versionApp, desactualizada, esMenor } from 'src/services/versionApp'

const router = useRouter()
const auth = useAuthStore()
const version = versionApp()
const info = reactive({ versionMinima: desactualizada.versionMinima, urlDescarga: desactualizada.urlDescarga })
const revisando = ref(false)

// Enlace externo: Capacitor lo abre en el navegador del celular (descarga del APK)
const abrir = () => {
  window.location.href = info.urlDescarga
}

const reintentar = async () => {
  revisando.value = true
  try {
    const { data } = await api.get('/version', { _sinSesion: true })
    info.versionMinima = data.versionMinima
    info.urlDescarga = data.urlDescarga
    // Solo sale de aquí si la versión instalada ya cumple (ej. TI bajó la mínima)
    if (!esMenor(version, data.versionMinima)) router.replace(auth.isAuthenticated ? auth.rutaInicio : '/login')
  } catch {
    // sigue desactualizada (el interceptor la deja aquí) o sin red
  } finally {
    revisando.value = false
  }
}

onMounted(async () => {
  try {
    const { data } = await api.get('/version', { _sinSesion: true })
    info.versionMinima = data.versionMinima
    info.urlDescarga = data.urlDescarga
  } catch {
    // sin red: se muestra lo de la última respuesta
  }
})

defineOptions({ name: 'ActualizarAppPage' })
</script>
