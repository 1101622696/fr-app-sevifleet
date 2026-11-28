<template>
  <q-page class="q-pa-md">
    <div style="max-width: 640px; margin: 0 auto" class="column q-gutter-md">
      <q-banner v-if="!red.conectado" rounded class="bg-orange-1">
        Las solicitudes necesitan señal: el administrador las aprueba en línea.
      </q-banner>

      <q-btn unelevated no-caps color="primary" icon="add" label="Solicitar vehículo" :disable="!red.conectado" @click="abrirNueva" />

      <q-card flat bordered>
        <q-card-section class="row items-center">
          <div class="text-subtitle2 col">Mis solicitudes</div>
          <q-btn flat dense round icon="refresh" :loading="cargando" :disable="!red.conectado" @click="cargar" />
        </q-card-section>
        <q-list separator>
          <q-item v-for="s in solicitudes" :key="s.id">
            <q-item-section>
              <q-item-label>{{ s.destino }}</q-item-label>
              <q-item-label caption>{{ fechaHora(s.fechaRequerida) }} · {{ s.motivo }}</q-item-label>
              <q-item-label v-if="s.vehiculoAsignado" caption class="text-positive">Vehículo: {{ s.vehiculoAsignado.placa }}</q-item-label>
              <q-item-label v-if="s.motivoRechazo" caption class="text-negative">Motivo: {{ s.motivoRechazo }}</q-item-label>
            </q-item-section>
            <q-item-section side top>
              <q-chip dense :color="ESTADOS[s.estado].color" text-color="white" :label="ESTADOS[s.estado].texto" />
              <q-btn
                v-if="s.estado === 'aprobada'"
                flat
                dense
                no-caps
                size="sm"
                color="primary"
                label="Hacer preoperacional"
                to="/app/preoperacional"
              />
              <q-btn
                v-if="['pendiente', 'aprobada'].includes(s.estado)"
                flat
                dense
                no-caps
                size="sm"
                color="negative"
                label="Cancelar"
                :disable="!red.conectado"
                @click="cancelar(s)"
              />
            </q-item-section>
          </q-item>
          <q-item v-if="!cargando && !solicitudes.length">
            <q-item-section class="text-grey-7 text-center">No tienes solicitudes</q-item-section>
          </q-item>
        </q-list>
      </q-card>
    </div>

    <!-- Nueva solicitud -->
    <q-dialog v-model="dialogo">
      <q-card style="width: 420px; max-width: 95vw">
        <q-card-section class="text-h6">Solicitar vehículo</q-card-section>
        <q-form @submit.prevent="crear">
          <q-card-section class="q-gutter-md">
            <q-input v-model="nueva.destino" outlined label="Destino" maxlength="200" :rules="[(v) => !!v?.trim() || 'Obligatorio']" />
            <q-input v-model="nueva.motivo" outlined type="textarea" autogrow label="Motivo" maxlength="500" :rules="[(v) => !!v?.trim() || 'Obligatorio']" />
            <q-input v-model="nueva.fechaHora" outlined type="datetime-local" label="¿Para cuándo?" stack-label :min="minimo" :rules="[(v) => !!v || 'Obligatorio']" />
          </q-card-section>
          <q-card-actions align="right">
            <q-btn v-close-popup flat no-caps label="Cancelar" />
            <q-btn type="submit" unelevated no-caps color="primary" label="Enviar solicitud" :loading="creando" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { useRedStore } from 'src/stores/red'
import { useCatalogosStore } from 'src/stores/catalogos'
import { fechaHora } from 'src/utils/formato'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const red = useRedStore()
const catalogos = useCatalogosStore()

const ESTADOS = {
  pendiente: { texto: 'Pendiente', color: 'orange' },
  aprobada: { texto: 'Aprobada', color: 'positive' },
  rechazada: { texto: 'Rechazada', color: 'negative' },
  completada: { texto: 'Completada', color: 'primary' },
  cancelada: { texto: 'Cancelada', color: 'grey' },
}

const solicitudes = ref([])
const cargando = ref(false)

const cargar = async () => {
  if (!red.conectado) return
  cargando.value = true
  try {
    const { data } = await api.get('/solicitudes/mias', { params: { porPagina: 50 } })
    solicitudes.value = data.datos
  } catch (error) {
    $q.notify({ type: 'negative', message: mensajeDeError(error) })
  } finally {
    cargando.value = false
  }
}
onMounted(cargar)

// --- Nueva ---
const dialogo = ref(false)
const creando = ref(false)
const nueva = ref({ destino: '', motivo: '', fechaHora: '' })
const minimo = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)

const abrirNueva = () => {
  nueva.value = { destino: '', motivo: '', fechaHora: '' }
  dialogo.value = true
}

const crear = async () => {
  creando.value = true
  try {
    await api.post('/solicitudes', {
      destino: nueva.value.destino.trim(),
      motivo: nueva.value.motivo.trim(),
      // La hora que escribe el usuario es hora de Colombia
      fechaRequerida: `${nueva.value.fechaHora}:00-05:00`,
    })
    dialogo.value = false
    $q.notify({ type: 'positive', message: 'Solicitud enviada', caption: 'Te avisaremos cuando la aprueben' })
    cargar()
  } catch (error) {
    $q.notify({ type: 'negative', message: mensajeDeError(error, 'No se pudo enviar la solicitud') })
  } finally {
    creando.value = false
  }
}

const cancelar = (s) => {
  $q.dialog({
    title: 'Cancelar solicitud',
    message: `¿Cancelar la solicitud a ${s.destino}?`,
    cancel: { label: 'No', flat: true },
    ok: { label: 'Sí, cancelar', color: 'negative' },
  }).onOk(async () => {
    try {
      await api.patch(`/solicitudes/${s.id}/cancelar`)
      cargar()
      catalogos.actualizar({ forzar: true })
    } catch (error) {
      $q.notify({ type: 'negative', message: mensajeDeError(error) })
    }
  })
}

defineOptions({ name: 'SolicitudesPage' })
</script>
