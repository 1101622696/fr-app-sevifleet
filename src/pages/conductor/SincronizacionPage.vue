<template>
  <q-page class="q-pa-md">
    <div class="column q-gutter-md" style="max-width: 640px; margin: 0 auto">
      <!-- Estado general -->
      <q-card flat bordered>
        <q-card-section class="row items-center no-wrap">
          <q-icon :name="red.conectado ? 'wifi' : 'wifi_off'" :color="red.conectado ? 'positive' : 'orange'" size="28px" />
          <div class="q-ml-md col">
            <div class="text-subtitle1 text-weight-medium">
              {{ red.conectado ? 'Con conexión' : 'Sin señal' }}
            </div>
            <div class="text-caption text-grey-7">
              Último envío: {{ sincronizacion.ultimaSincronizacion ? tiempoRelativo(sincronizacion.ultimaSincronizacion) : 'aún no' }}
            </div>
          </div>
          <q-btn
            unelevated
            no-caps
            color="primary"
            icon="sync"
            label="Enviar ahora"
            :loading="sincronizacion.sincronizando"
            :disable="!red.conectado || sincronizacion.pendientes.length === 0"
            @click="sincronizacion.reintentarTodo()"
          />
        </q-card-section>
      </q-card>

      <!-- Pendientes y con problema -->
      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1 text-weight-medium">Registros sin enviar</div>
          <div class="text-caption text-grey-7">
            Se envían solos cuando hay señal. No desinstales la app ni borres sus datos mientras haya pendientes.
          </div>
        </q-card-section>
        <q-separator />

        <q-list v-if="lista.length" separator>
          <q-item v-for="item in lista" :key="item.id">
            <q-item-section avatar>
              <q-icon :name="iconoTipo(item.tipo)" color="grey-8" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ item.descripcion || item.tipo }}</q-item-label>
              <q-item-label caption>Creado {{ fechaHora(item.creadoEn) }}</q-item-label>
              <q-item-label v-if="item.ultimoError" caption :class="item.estado === 'rechazado' ? 'text-negative' : 'text-orange-9'">
                {{ item.ultimoError }}
              </q-item-label>
              <q-item-label v-if="item.estado === 'pendiente' && item.proximoIntento > ahora" caption>
                Próximo intento {{ tiempoRelativo(item.proximoIntento) }}
              </q-item-label>
            </q-item-section>
            <q-item-section side top>
              <q-chip dense square :color="colorEstado(item.estado)" text-color="white" :label="textoEstado(item.estado)" />
              <div class="row q-gutter-xs q-mt-xs">
                <q-btn
                  v-if="item.estado !== 'enviando'"
                  flat
                  dense
                  round
                  size="sm"
                  icon="refresh"
                  aria-label="Reintentar"
                  :disable="!red.conectado"
                  @click="sincronizacion.reintentar(item.id)"
                />
                <q-btn
                  v-if="item.estado === 'rechazado'"
                  flat
                  dense
                  round
                  size="sm"
                  icon="delete"
                  color="negative"
                  aria-label="Descartar"
                  @click="confirmarDescartar(item)"
                />
              </div>
            </q-item-section>
          </q-item>
        </q-list>

        <q-card-section v-else class="text-center text-grey-7">
          <q-icon name="cloud_done" size="40px" color="positive" />
          <div class="q-mt-sm">Todo está enviado</div>
        </q-card-section>
      </q-card>

      <!-- Registros de otra persona que usó este celular -->
      <q-banner v-if="sincronizacion.deOtrosUsuarios.length" class="bg-grey-3" rounded>
        Hay {{ sincronizacion.deOtrosUsuarios.length }} registro(s) de otra persona que usó este celular. Se enviarán
        cuando esa persona vuelva a iniciar sesión aquí.
      </q-banner>

      <!-- Datos guardados para trabajar sin señal -->
      <q-card flat bordered>
        <q-card-section class="row items-center">
          <div class="col">
            <div class="text-subtitle1 text-weight-medium">Datos guardados en el celular</div>
            <div class="text-caption text-grey-7">Para hacer el preoperacional sin señal</div>
          </div>
          <q-btn
            flat
            no-caps
            color="primary"
            icon="download"
            label="Actualizar"
            :loading="catalogos.actualizando"
            :disable="!red.conectado"
            @click="catalogos.actualizar({ forzar: true })"
          />
        </q-card-section>
        <q-list dense>
          <q-item v-for="dato in datosGuardados" :key="dato.clave">
            <q-item-section>{{ dato.titulo }}</q-item-section>
            <q-item-section side>
              <span class="text-caption">
                {{ dato.cantidad }} · {{ catalogos.actualizadoEn[dato.clave] ? tiempoRelativo(catalogos.actualizadoEn[dato.clave]) : 'sin descargar' }}
              </span>
            </q-item-section>
          </q-item>
        </q-list>
      </q-card>

      <q-btn v-if="esDesarrollo" outline no-caps icon="science" label="(Desarrollo) Encolar registro de prueba" @click="encolarPrueba" />
    </div>
  </q-page>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useQuasar } from 'quasar'
import { useRedStore } from 'src/stores/red'
import { useSincronizacionStore } from 'src/stores/sincronizacion'
import { useCatalogosStore } from 'src/stores/catalogos'
import { fechaHora, tiempoRelativo } from 'src/utils/formato'
import { nuevoUuid } from 'src/utils/uuid'

const $q = useQuasar()
const red = useRedStore()
const sincronizacion = useSincronizacionStore()
const catalogos = useCatalogosStore()
const esDesarrollo = process.env.DEV

// Reloj para los textos "próximo intento en..."
const ahora = ref(Date.now())
let reloj = null
onMounted(() => {
  sincronizacion.recargar()
  reloj = setInterval(() => (ahora.value = Date.now()), 15000)
})
onUnmounted(() => clearInterval(reloj))

const lista = computed(() => [...sincronizacion.rechazados, ...sincronizacion.pendientes])

const datosGuardados = computed(() => [
  { clave: 'vehiculos', titulo: 'Vehículos', cantidad: catalogos.vehiculos.length },
  { clave: 'plantillas', titulo: 'Formularios', cantidad: catalogos.plantillas.length },
  { clave: 'configuracion', titulo: 'Configuración', cantidad: catalogos.configuracion ? 1 : 0 },
  { clave: 'solicitudes', titulo: 'Solicitudes aprobadas', cantidad: catalogos.solicitudes.length },
])

const ICONOS = { preoperacional: 'fact_check', iniciar_viaje: 'play_circle', finalizar_viaje: 'stop_circle', prueba: 'science' }
const iconoTipo = (tipo) => ICONOS[tipo] ?? 'description'

const ESTADOS = {
  pendiente: { texto: 'Pendiente', color: 'orange' },
  enviando: { texto: 'Enviando', color: 'primary' },
  rechazado: { texto: 'Con problema', color: 'negative' },
}
const textoEstado = (estado) => ESTADOS[estado]?.texto ?? estado
const colorEstado = (estado) => ESTADOS[estado]?.color ?? 'grey'

const confirmarDescartar = (item) => {
  $q.dialog({
    title: 'Descartar registro',
    message: `"${item.descripcion || item.tipo}" se borrará del celular con sus fotos y NO llegará al sistema. ¿Seguro?`,
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: 'Descartar', color: 'negative' },
  }).onOk(() => sincronizacion.descartar(item.id))
}

const encolarPrueba = () => {
  sincronizacion.encolar({
    tipo: 'prueba',
    uuid: nuevoUuid(),
    descripcion: `Prueba ${new Date().toLocaleTimeString('es-CO')}`,
    payload: {},
  })
}

defineOptions({ name: 'SincronizacionPage' })
</script>
