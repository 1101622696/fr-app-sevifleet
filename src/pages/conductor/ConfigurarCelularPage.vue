<template>
  <q-page class="q-pa-md">
    <div style="max-width: 560px; margin: 0 auto" class="column q-gutter-md">
      <div>
        <div class="text-h6">Configurar el celular</div>
        <div class="text-body2 text-grey-7">
          Android apaga las apps en segundo plano para ahorrar batería. Estos pasos evitan que la ronda deje de registrarse. Se hacen una sola vez.
        </div>
      </div>

      <q-banner v-if="!esNativo" rounded class="bg-orange-1">Esta configuración solo aplica en la app del celular.</q-banner>

      <q-list v-else bordered separator class="rounded-borders">
        <!-- 1. Ubicación -->
        <q-item>
          <q-item-section avatar>
            <q-icon :name="permisos?.autorizado ? 'check_circle' : 'location_on'" :color="permisos?.autorizado ? 'positive' : 'primary'" />
          </q-item-section>
          <q-item-section>
            <q-item-label>1. Permiso de ubicación</q-item-label>
            <q-item-label caption>Elige "Mientras se usa la app". La ronda sigue con la pantalla apagada gracias a la notificación fija.</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn v-if="!permisos?.autorizado" unelevated dense no-caps color="primary" label="Permitir" @click="permitirUbicacion" />
          </q-item-section>
        </q-item>

        <!-- 2. GPS encendido -->
        <q-item>
          <q-item-section avatar>
            <q-icon :name="permisos?.gpsEncendido ? 'check_circle' : 'gps_off'" :color="permisos?.gpsEncendido ? 'positive' : 'orange-9'" />
          </q-item-section>
          <q-item-section>
            <q-item-label>2. Ubicación (GPS) encendida</q-item-label>
            <q-item-label caption>Desliza desde arriba y activa "Ubicación".</q-item-label>
          </q-item-section>
        </q-item>

        <!-- 3. Batería -->
        <q-item>
          <q-item-section avatar><q-icon :name="pasos.bateria ? 'check_circle' : 'battery_alert'" :color="pasos.bateria ? 'positive' : 'primary'" /></q-item-section>
          <q-item-section>
            <q-item-label>3. Batería sin restricciones</q-item-label>
            <q-item-label caption>En la pantalla que se abre, elige "Sin restricciones" o "Permitir" para Preoperacionales Sevicol.</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn unelevated dense no-caps color="primary" label="Abrir" @click="abrirBateria" />
          </q-item-section>
        </q-item>

        <!-- 4. Fabricante -->
        <q-item>
          <q-item-section avatar><q-icon :name="pasos.fabricante ? 'check_circle' : 'phonelink_setup'" :color="pasos.fabricante ? 'positive' : 'primary'" /></q-item-section>
          <q-item-section>
            <q-item-label>4. Ajustes del fabricante</q-item-label>
            <q-item-label caption>
              Xiaomi: "Inicio automático" y "Sin restricciones". Samsung: quita la app de "Apps en suspensión". Huawei/Honor: "Gestionar manualmente" y activa todo.
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn unelevated dense no-caps color="primary" label="Abrir" @click="abrirFabricante" />
          </q-item-section>
        </q-item>

        <!-- 5. Voz -->
        <q-item>
          <q-item-section avatar><q-icon :name="pasos.voz ? 'check_circle' : 'record_voice_over'" :color="pasos.voz ? 'positive' : 'primary'" /></q-item-section>
          <q-item-section>
            <q-item-label>5. Probar el aviso de voz</q-item-label>
            <q-item-label caption>Sube el volumen multimedia. Si usas intercomunicador Bluetooth, conéctalo antes.</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-btn unelevated dense no-caps color="primary" label="Probar" @click="probarVoz" />
          </q-item-section>
        </q-item>
      </q-list>

      <router-link v-if="esNativo" to="/privacidad" class="text-primary text-caption text-center">Política de tratamiento de datos</router-link>
      <q-btn v-if="esNativo" unelevated no-caps size="lg" color="positive" icon="done" label="Listo" :disable="!permisos?.autorizado" @click="terminar" />
    </div>
  </q-page>
</template>

<script setup>
import { ref, reactive, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { App } from '@capacitor/app'
import { estadoPermisos, pedirPermisoUbicacion, abrirOptimizacionBateria, abrirAjustesFabricante } from 'src/services/gps'
import { hablar } from 'src/services/voz'
import { aceptarAvisoUbicacion, marcarCelularConfigurado } from 'src/services/configuracionCelular'
import { esNativo } from 'src/utils/plataforma'

const $q = useQuasar()
const router = useRouter()

const permisos = ref(null)
const pasos = reactive({ bateria: false, fabricante: false, voz: false })

const revisar = async () => {
  if (esNativo) permisos.value = await estadoPermisos().catch(() => null)
}

// Al volver de los ajustes de Android, se revisa de nuevo
let escucha = null
onMounted(async () => {
  await revisar()
  if (esNativo) escucha = await App.addListener('resume', revisar)
})
onBeforeUnmount(() => escucha?.remove())

const permitirUbicacion = () => {
  $q.dialog({
    title: 'Uso de tu ubicación',
    message:
      'Preoperacionales Sevicol recopila tu ubicación para registrar el recorrido de la ronda y controlar la velocidad, incluso con la app cerrada o la pantalla apagada. Solo entre "Iniciar ronda" y "Finalizar ronda".',
    cancel: { label: 'No ahora', flat: true },
    ok: { label: 'Entendido, continuar', color: 'primary' },
    persistent: true,
  }).onOk(async () => {
    await aceptarAvisoUbicacion()
    await pedirPermisoUbicacion().catch(() => {})
    await revisar()
  })
}

const abrirBateria = async () => {
  try {
    await abrirOptimizacionBateria()
  } catch {
    $q.notify({ type: 'info', message: 'Este celular ya no restringe la app o no tiene ese ajuste' })
  }
  pasos.bateria = true
}

const abrirFabricante = async () => {
  try {
    await abrirAjustesFabricante()
  } catch {
    $q.notify({ type: 'info', message: 'Este celular no tiene ajustes adicionales del fabricante' })
  }
  pasos.fabricante = true
}

const probarVoz = async () => {
  await hablar('Exceso de velocidad. Por favor, reduzca la velocidad.')
  pasos.voz = true
}

const terminar = async () => {
  await marcarCelularConfigurado()
  $q.notify({ type: 'positive', message: 'Celular listo para las rondas' })
  router.replace('/app')
}

defineOptions({ name: 'ConfigurarCelularPage' })
</script>
