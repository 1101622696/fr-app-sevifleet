<template>
  <q-page class="q-pa-md">
    <div style="max-width: 560px; margin: 0 auto" class="column q-gutter-md">
      <q-banner v-if="!gpsDisponible" rounded class="bg-orange-1">
        La ronda solo se registra desde la app del celular.
      </q-banner>

      <!-- ================= RONDA EN CURSO ================= -->
      <template v-else-if="ronda.activa">
        <q-card flat bordered>
          <q-card-section class="row items-center no-wrap">
            <q-avatar color="secondary" text-color="white" icon="two_wheeler" size="48px" />
            <div class="q-ml-md col">
              <div class="text-subtitle1 text-weight-medium">Ronda en curso · {{ ronda.ronda.placa }}</div>
              <div class="text-caption text-grey-7">Desde las {{ hora(ronda.ronda.horaInicio) }} · {{ duracion }}</div>
            </div>
          </q-card-section>

          <q-separator />

          <!-- Velocímetro -->
          <q-card-section class="text-center q-py-lg">
            <div class="text-caption text-grey-7">Velocidad</div>
            <div class="velocidad" :class="excedido ? 'text-negative' : 'text-dark'">
              {{ ronda.velocidadKmh ?? '--' }}<span class="text-h6"> km/h</span>
            </div>
            <div class="text-caption" :class="excedido ? 'text-negative text-weight-bold' : 'text-grey-7'">
              {{ excedido ? '¡Reduce la velocidad!' : `Límite ${ronda.limite()} km/h` }}
            </div>
          </q-card-section>

          <q-separator />

          <q-card-section class="row text-center">
            <div class="col">
              <div class="text-h6">{{ ronda.distanciaKm.toFixed(1) }} km</div>
              <div class="text-caption text-grey-7">Recorrido</div>
            </div>
            <div class="col">
              <div class="text-h6">{{ ronda.ronda.maximaKmh || '--' }}</div>
              <div class="text-caption text-grey-7">Máx. km/h</div>
            </div>
            <div class="col">
              <div class="text-h6">{{ ronda.puntosPendientes }}</div>
              <div class="text-caption text-grey-7">Puntos por enviar</div>
            </div>
          </q-card-section>
        </q-card>

        <q-banner v-if="!ronda.confirmada" rounded class="bg-blue-1">
          <template #avatar><q-icon name="cloud_upload" color="primary" /></template>
          El recorrido se está guardando en el celular. Se enviará cuando haya señal; no necesitas hacer nada.
        </q-banner>

        <q-banner v-if="sinSenalGps" rounded class="bg-orange-1">
          <template #avatar><q-icon name="gps_off" color="orange-9" /></template>
          No llegan ubicaciones hace {{ minutosSinPunto }} min. Si estás en movimiento, revisa que la ubicación (GPS) esté encendida.
        </q-banner>

        <q-btn unelevated no-caps size="lg" color="negative" icon="stop_circle" label="Finalizar ronda" :loading="procesando" @click="confirmarFin" />
        <div class="text-caption text-grey-7 text-center">
          Puedes bloquear la pantalla o usar otras apps: el recorrido se sigue registrando.
        </div>
      </template>

      <!-- ================= INICIAR ================= -->
      <template v-else>
        <div class="text-h6">Iniciar ronda</div>

        <q-banner v-if="!motos.length" rounded class="bg-grey-2">
          No hay motos disponibles para ronda (solo motos sin GPS físico).
          <template v-if="!red.conectado"> Conéctate para actualizar la lista.</template>
        </q-banner>

        <template v-else>
          <q-select
            v-model="vehiculoId"
            outlined
            emit-value
            map-options
            use-input
            input-debounce="0"
            label="Moto"
            :options="opcionesFiltradas"
            @filter="filtrar"
          >
            <template #prepend><q-icon name="two_wheeler" /></template>
          </q-select>

          <template v-if="vehiculoId">
            <q-banner v-if="preopVigente" rounded class="bg-green-1">
              <template #avatar><q-icon name="check_circle" color="positive" /></template>
              Preoperacional vigente de las {{ hora(preopVigente.realizadoEn) }}.
            </q-banner>
            <q-banner v-else-if="red.conectado" rounded class="bg-orange-1">
              <template #avatar><q-icon name="help" color="orange-9" /></template>
              No hay un preoperacional de esta moto en este celular en las últimas {{ horasVigencia }} horas.
              Si lo hiciste en otro celular, puedes iniciar y el sistema lo verificará.
              <template #action>
                <q-btn flat no-caps color="orange-9" label="Hacer preoperacional" to="/app/preoperacional" />
              </template>
            </q-banner>
            <q-banner v-else rounded class="bg-red-1">
              <template #avatar><q-icon name="block" color="negative" /></template>
              Para iniciar sin señal, primero haz el preoperacional de esta moto en este celular.
              <template #action>
                <q-btn flat no-caps color="negative" label="Hacer preoperacional" to="/app/preoperacional" />
              </template>
            </q-banner>
          </template>

          <q-btn
            unelevated
            no-caps
            size="lg"
            color="secondary"
            icon="play_circle"
            label="Iniciar ronda"
            :disable="!puedeIniciar"
            :loading="procesando"
            @click="iniciarRonda"
          />
          <q-btn flat no-caps color="primary" icon="settings_suggest" label="Configurar el celular para las rondas" to="/app/configurar-celular" />
        </template>
      </template>
    </div>

    <!-- Aviso de ubicación (requisito de Google Play, antes de pedir el permiso) -->
    <q-dialog v-model="avisoVisible" persistent>
      <q-card style="max-width: 420px">
        <q-card-section class="row items-center no-wrap">
          <q-icon name="location_on" color="primary" size="36px" />
          <div class="text-h6 q-ml-sm">Uso de tu ubicación</div>
        </q-card-section>
        <q-card-section class="text-body2">
          <p>
            <b>Preoperacionales Sevicol</b> recopila tu ubicación para registrar el recorrido de la ronda y controlar la velocidad,
            <b>incluso cuando la app está cerrada o la pantalla apagada</b>.
          </p>
          <p>La ubicación solo se registra entre "Iniciar ronda" y "Finalizar ronda". Fuera de la ronda no se recopila.</p>
          <p>Mientras la ronda está activa verás una notificación fija que lo indica.</p>
          <router-link to="/privacidad" class="text-primary">Ver la política de tratamiento de datos</router-link>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="No ahora" />
          <q-btn unelevated no-caps color="primary" label="Entendido, continuar" @click="aceptarAviso" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { useRondaStore } from 'src/stores/ronda'
import { useCatalogosStore } from 'src/stores/catalogos'
import { useRedStore } from 'src/stores/red'
import { gpsDisponible, estadoPermisos, pedirPermisoUbicacion } from 'src/services/gps'
import { avisoUbicacionAceptado, aceptarAvisoUbicacion } from 'src/services/configuracionCelular'

const $q = useQuasar()
const route = useRoute()
const ronda = useRondaStore()
const catalogos = useCatalogosStore()
const red = useRedStore()

const hora = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Bogota' })
const horasVigencia = computed(() => catalogos.configuracion?.horasVigenciaPreoperacional ?? 12)

// --- Reloj (duración y alerta de "sin GPS") ---
const ahora = ref(Date.now())
let reloj = null
onMounted(() => {
  reloj = setInterval(() => (ahora.value = Date.now()), 1000)
})
onBeforeUnmount(() => clearInterval(reloj))

const duracion = computed(() => {
  if (!ronda.ronda) return ''
  const s = Math.max(0, Math.floor((ahora.value - new Date(ronda.ronda.horaInicio).getTime()) / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  return h ? `${h} h ${m} min` : `${m} min`
})

const excedido = computed(() => ronda.velocidadKmh != null && ronda.velocidadKmh > ronda.limite())

// Quieto el plugin deja de capturar (ahorra batería), así que solo se avisa si hubo puntos antes
const minutosSinPunto = computed(() => (ronda.ultimoPuntoEn ? Math.floor((ahora.value - ronda.ultimoPuntoEn) / 60000) : 0))
const sinSenalGps = ref(false)
watch(minutosSinPunto, async (min) => {
  if (min < 10) {
    sinSenalGps.value = false
    return
  }
  const permisos = await estadoPermisos().catch(() => null)
  sinSenalGps.value = permisos ? !permisos.gpsEncendido : false
})

// --- Selección de moto ---
const motos = computed(() =>
  catalogos.vehiculos
    .filter((v) => v.tipo === 'moto' && !v.tieneGpsFisico)
    .map((v) => ({ label: `${v.placa}${v.sucursal ? ' · ' + v.sucursal.nombre : ''}`, value: v.id })),
)
const opcionesFiltradas = ref([])
const filtrar = (texto, actualizar) =>
  actualizar(() => {
    const t = texto.trim().toUpperCase()
    opcionesFiltradas.value = t ? motos.value.filter((o) => o.label.toUpperCase().includes(t)) : motos.value
  })

const vehiculoId = ref(null)
const preopVigente = ref(null)

watch(
  vehiculoId,
  async (id) => {
    preopVigente.value = id ? await ronda.preoperacionalVigente(id) : null
  },
  { immediate: true },
)

onMounted(() => {
  opcionesFiltradas.value = motos.value
  const desdeRuta = route.query.vehiculo
  if (desdeRuta && motos.value.some((m) => m.value === desdeRuta)) vehiculoId.value = desdeRuta
  else if (motos.value.length === 1) vehiculoId.value = motos.value[0].value
})

const puedeIniciar = computed(() => !!vehiculoId.value && (!!preopVigente.value || red.conectado))

// --- Iniciar ---
const procesando = ref(false)
const avisoVisible = ref(false)

const iniciarRonda = async () => {
  if (!(await avisoUbicacionAceptado())) {
    avisoVisible.value = true
    return
  }
  await continuarInicio()
}

const aceptarAviso = async () => {
  await aceptarAvisoUbicacion()
  avisoVisible.value = false
  await continuarInicio()
}

const continuarInicio = async () => {
  procesando.value = true
  try {
    let permisos = await estadoPermisos()
    if (!permisos.autorizado) {
      await pedirPermisoUbicacion().catch(() => {})
      permisos = await estadoPermisos()
    }
    if (!permisos.autorizado) {
      $q.dialog({
        title: 'Permiso de ubicación',
        message: 'Sin el permiso de ubicación no se puede registrar la ronda. Actívalo en Ajustes > Apps > Preoperacionales Sevicol > Permisos > Ubicación.',
      })
      return
    }
    if (!permisos.gpsEncendido) {
      $q.notify({ type: 'warning', message: 'Enciende la ubicación (GPS) del celular', timeout: 5000 })
      return
    }

    const vehiculo = catalogos.vehiculoPorId.get(vehiculoId.value)
    await ronda.empezar({ vehiculo, preoperacional: preopVigente.value })
    $q.notify({ type: 'positive', message: `Ronda iniciada · ${vehiculo.placa}`, caption: 'Buen viaje. Respeta el límite de velocidad.' })
  } catch (error) {
    $q.notify({ type: 'negative', message: 'No se pudo iniciar la ronda', caption: error.message })
  } finally {
    procesando.value = false
  }
}

// --- Finalizar ---
const confirmarFin = () => {
  $q.dialog({
    title: 'Finalizar ronda',
    message: `¿Terminaste la ronda con la moto ${ronda.ronda.placa}? Recorrido: ${ronda.distanciaKm.toFixed(1)} km.`,
    cancel: { label: 'Seguir en ronda', flat: true },
    ok: { label: 'Finalizar', color: 'negative' },
  }).onOk(async () => {
    procesando.value = true
    try {
      await ronda.finalizar()
      $q.notify({ type: 'positive', message: 'Ronda finalizada', caption: red.conectado ? 'Enviando...' : 'Se enviará apenas haya señal' })
    } catch (error) {
      $q.notify({ type: 'negative', message: 'No se pudo finalizar', caption: error.message })
    } finally {
      procesando.value = false
    }
  })
}

defineOptions({ name: 'RondaPage' })
</script>

<style scoped>
.velocidad {
  font-size: 72px;
  font-weight: 700;
  line-height: 1.1;
}
</style>
