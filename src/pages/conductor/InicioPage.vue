<template>
  <q-page class="q-pa-md">
    <div style="max-width: 560px; margin: 0 auto">
      <div class="text-h6 q-mb-xs">Hola, {{ primerNombre }}</div>
      <div class="text-body2 text-grey-7 q-mb-md">¿Qué vas a hacer hoy?</div>

      <!-- Recordatorio: vehículo aprobado esperando preoperacional -->
      <q-banner v-for="s in catalogos.solicitudes" :key="s.id" rounded class="bg-green-1 q-mb-sm">
        <template #avatar><q-icon name="event_available" color="positive" /></template>
        Tienes el vehículo <b>{{ s.vehiculoAsignado?.placa }}</b> aprobado para {{ fechaHora(s.fechaRequerida) }}.
        <template #action>
          <q-btn flat no-caps color="positive" label="Hacer preoperacional" to="/app/preoperacional" />
        </template>
      </q-banner>

      <!-- Ronda en curso: siempre visible arriba -->
      <q-banner v-if="ronda.activa" rounded class="bg-secondary text-white q-mb-sm">
        <template #avatar><q-icon name="two_wheeler" /></template>
        Ronda en curso con la moto <b>{{ ronda.ronda.placa }}</b> desde las {{ hora(ronda.ronda.horaInicio) }}.
        <template #action>
          <q-btn flat no-caps label="Ver ronda" to="/app/ronda" />
        </template>
      </q-banner>

      <q-banner v-if="!celularConfigurado" rounded class="bg-blue-1 q-mb-sm">
        <template #avatar><q-icon name="settings_suggest" color="primary" /></template>
        Antes de tu primera ronda, configura el celular para que el GPS no se apague.
        <template #action>
          <q-btn flat no-caps color="primary" label="Configurar" to="/app/configurar-celular" />
        </template>
      </q-banner>

      <q-banner v-if="borradorPendiente" rounded class="bg-orange-1 q-mb-sm">
        <template #avatar><q-icon name="edit_note" color="orange-9" /></template>
        Tienes un preoperacional sin terminar.
        <template #action>
          <q-btn flat no-caps color="orange-9" label="Continuar" to="/app/preoperacional" />
        </template>
      </q-banner>

      <div class="column q-gutter-md q-mt-sm">
        <q-card
          v-for="accion in acciones"
          :key="accion.titulo"
          v-ripple="!!accion.to"
          flat
          bordered
          :class="{ 'cursor-pointer': accion.to }"
          @click="accion.to && $router.push(accion.to)"
        >
          <q-item class="q-py-md">
            <q-item-section avatar>
              <q-avatar :color="accion.to ? accion.color : 'grey-4'" text-color="white" :icon="accion.icono" size="52px" />
            </q-item-section>
            <q-item-section>
              <q-item-label class="text-subtitle1 text-weight-medium">{{ accion.titulo }}</q-item-label>
              <q-item-label caption>{{ accion.descripcion }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon v-if="accion.to" name="chevron_right" />
              <q-badge v-else color="grey-5" label="Próximamente" />
            </q-item-section>
          </q-item>
        </q-card>
      </div>
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from 'src/stores/auth'
import { useCatalogosStore } from 'src/stores/catalogos'
import { useBorradorPreoperacionalStore } from 'src/stores/borradorPreoperacional'
import { useRondaStore } from 'src/stores/ronda'
import { fechaHora } from 'src/utils/formato'
import { celularYaConfigurado } from 'src/services/configuracionCelular'
import { esNativo } from 'src/utils/plataforma'

const auth = useAuthStore()
const catalogos = useCatalogosStore()
const borrador = useBorradorPreoperacionalStore()
const ronda = useRondaStore()
const hora = (iso) => new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', timeZone: 'America/Bogota' })

const primerNombre = computed(() => (auth.usuario?.nombre ?? '').split(' ')[0])
const borradorPendiente = ref(false)
const celularConfigurado = ref(true)

onMounted(async () => {
  borradorPendiente.value = !!(await borrador.leerGuardado())
  celularConfigurado.value = !esNativo || (await celularYaConfigurado())
})

const acciones = [
  { titulo: 'Hacer preoperacional', descripcion: 'Inspección del vehículo antes de salir', icono: 'fact_check', color: 'primary', to: '/app/preoperacional' },
  { titulo: 'Ronda en moto', descripcion: 'Iniciar o finalizar el registro del recorrido', icono: 'two_wheeler', color: 'secondary', to: '/app/ronda' },
  { titulo: 'Solicitar vehículo', descripcion: 'Pedir un carro para una diligencia', icono: 'directions_car', color: 'accent', to: '/app/solicitudes' },
]

defineOptions({ name: 'InicioPage' })
</script>
