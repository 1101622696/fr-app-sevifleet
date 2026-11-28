<template>
  <q-page class="q-pa-md">
    <div style="max-width: 900px; margin: 0 auto">
      <q-btn flat dense no-caps icon="arrow_back" label="Vehículos" class="q-mb-sm" to="/admin/vehiculos" />

      <div v-if="cargando && !v" class="flex flex-center q-pa-xl"><q-spinner size="40px" color="primary" /></div>
      <q-banner v-else-if="error" rounded class="bg-red-1 text-negative">
        {{ error }}
        <template #action><q-btn flat no-caps label="Reintentar" @click="cargar" /></template>
      </q-banner>

      <template v-if="v">
        <!-- Encabezado -->
        <q-card flat bordered class="q-mb-md">
          <q-card-section class="row items-center q-col-gutter-md">
            <div class="col-auto">
              <q-avatar size="56px" :color="v.activo ? 'primary' : 'grey'" text-color="white" :icon="v.tipo === 'moto' ? 'two_wheeler' : 'directions_car'" />
            </div>
            <div class="col">
              <div class="text-h5">
                {{ v.placa }}
                <q-badge v-if="!v.activo" color="grey" label="Inactivo" class="q-ml-sm" />
              </div>
              <div class="text-body2 text-grey-8">
                {{ [v.marca, v.modelo].filter(Boolean).join(' ') || 'Sin marca' }} · {{ v.tipoPropiedad === 'empresa' ? 'Empresa' : 'Personal' }} ·
                {{ v.sucursal?.nombre ?? 'Sin sucursal' }}
              </div>
              <div class="text-caption text-grey-7">
                <template v-if="v.tieneGpsFisico">GPS físico · {{ v.objectnoWebfleet ? `WebFleet ${v.objectnoWebfleet}` : 'sin vincular a WebFleet' }}</template>
                <template v-else-if="v.tipo === 'moto'">Ronda registrada con la app</template>
                <template v-else>Sin GPS</template>
              </div>
            </div>
            <div class="col-12 col-sm-auto q-gutter-sm">
              <q-btn outline no-caps color="primary" icon="edit" label="Editar" @click="editar = true" />
              <q-btn
                flat
                no-caps
                :color="v.activo ? 'negative' : 'positive'"
                :icon="v.activo ? 'block' : 'check_circle'"
                :label="v.activo ? 'Desactivar' : 'Activar'"
                @click="cambiarActivo"
              />
            </div>
          </q-card-section>
          <q-separator />
          <q-card-actions>
            <q-btn flat no-caps color="primary" icon="fact_check" label="Sus preoperacionales" :to="{ path: '/admin/preoperacionales', query: { busqueda: v.placa, ...RANGOS.mes() } }" />
            <q-btn v-if="v.tipo === 'moto'" flat no-caps color="primary" icon="route" label="Sus rondas" :to="{ path: '/admin/rondas', query: { busqueda: v.placa, ...RANGOS.mes() } }" />
          </q-card-actions>
        </q-card>

        <div class="row q-col-gutter-md">
          <!-- Documentos -->
          <div class="col-12 col-md-7">
            <q-card flat bordered>
              <q-card-section class="text-subtitle1">Documentos</q-card-section>
              <q-list separator>
                <q-item v-for="(nombre, tipo) in DOCUMENTOS" :key="tipo">
                  <q-item-section avatar>
                    <q-icon :name="ESTADOS_DOCUMENTO[v.documentos[tipo].estado].icono" :color="ESTADOS_DOCUMENTO[v.documentos[tipo].estado].color" />
                  </q-item-section>
                  <q-item-section>
                    <q-item-label>{{ nombre }}</q-item-label>
                    <q-item-label caption>
                      <template v-if="v.documentos[tipo].vence">
                        Vence {{ v.documentos[tipo].vence }} ·
                        {{ v.documentos[tipo].diasRestantes < 0 ? `vencido hace ${-v.documentos[tipo].diasRestantes} días` : `faltan ${v.documentos[tipo].diasRestantes} días` }}
                      </template>
                      <template v-else>Sin fecha de vencimiento</template>
                    </q-item-label>
                  </q-item-section>
                  <q-item-section side>
                    <div class="row q-gutter-xs">
                      <q-btn v-if="v.documentos[tipo].url" flat dense round icon="visibility" :href="v.documentos[tipo].url" target="_blank">
                        <q-tooltip>Ver archivo</q-tooltip>
                      </q-btn>
                      <q-btn flat dense no-caps color="primary" label="Actualizar" @click="abrirDocumento(tipo)" />
                    </div>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-card>
          </div>

          <!-- Mantenimiento -->
          <div class="col-12 col-md-5">
            <q-card flat bordered class="full-height">
              <q-card-section class="text-subtitle1">Mantenimiento</q-card-section>
              <q-card-section class="q-pt-none">
                <q-chip :color="ESTADOS_MANTENIMIENTO[v.mantenimiento.estado].color" text-color="white" :label="ESTADOS_MANTENIMIENTO[v.mantenimiento.estado].texto" />
                <q-list dense>
                  <q-item>
                    <q-item-section>Próximo mantenimiento</q-item-section>
                    <q-item-section side>{{ v.mantenimiento.kmProximo != null ? `${numero(v.mantenimiento.kmProximo)} km` : '—' }}</q-item-section>
                  </q-item>
                  <q-item>
                    <q-item-section>Último kilometraje</q-item-section>
                    <q-item-section side>{{ v.mantenimiento.ultimoKm != null ? `${numero(v.mantenimiento.ultimoKm)} km` : '—' }}</q-item-section>
                  </q-item>
                  <q-item>
                    <q-item-section>Reportado</q-item-section>
                    <q-item-section side>{{ fechaHora(v.mantenimiento.ultimoKmEn) }}</q-item-section>
                  </q-item>
                  <q-item>
                    <q-item-section>Faltan</q-item-section>
                    <q-item-section side :class="{ 'text-negative text-weight-bold': v.mantenimiento.kmRestantes <= 0 }">
                      {{ v.mantenimiento.kmRestantes != null ? `${numero(v.mantenimiento.kmRestantes)} km` : '—' }}
                    </q-item-section>
                  </q-item>
                </q-list>
                <div class="text-caption text-grey-7 q-mt-sm">El último kilometraje sale del preoperacional más reciente. Cambia el próximo mantenimiento con "Editar".</div>
              </q-card-section>
            </q-card>
          </div>
        </div>
      </template>
    </div>

    <DialogoVehiculo v-model="editar" :vehiculo="v" @guardado="cargar" />

    <!-- Documento -->
    <q-dialog v-model="dialogoDoc">
      <q-card style="width: 440px; max-width: 95vw">
        <q-card-section class="text-h6">{{ DOCUMENTOS[doc.tipo] }}</q-card-section>
        <q-card-section class="q-gutter-md">
          <q-input v-model="doc.vence" outlined type="date" stack-label label="Fecha de vencimiento" />
          <q-file v-model="doc.archivo" outlined clearable accept=".pdf,.jpg,.jpeg,.png,.webp" max-file-size="10485760" label="Archivo (PDF o foto, opcional)" @rejected="rechazado">
            <template #prepend><q-icon name="attach_file" /></template>
          </q-file>
          <div class="text-caption text-grey-7">Si solo cambias la fecha, no hace falta subir el archivo otra vez.</div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" />
          <q-btn unelevated no-caps color="primary" label="Guardar" :loading="doc.guardando" :disable="!doc.archivo && doc.vence === doc.venceOriginal" @click="guardarDocumento" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { subirConUrlFirmada } from 'src/services/subidaFirmada'
import DialogoVehiculo from 'components/admin/DialogoVehiculo.vue'
import { DOCUMENTOS, ESTADOS_DOCUMENTO, ESTADOS_MANTENIMIENTO } from 'src/utils/vehiculos'
import { RANGOS, numero } from 'src/utils/admin'
import { fechaHora } from 'src/utils/formato'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const route = useRoute()

const v = ref(null)
const cargando = ref(false)
const error = ref(null)
const editar = ref(false)

const cargar = async () => {
  cargando.value = true
  error.value = null
  try {
    v.value = (await api.get(`/vehiculos/${route.params.id}`)).data
  } catch (e) {
    error.value = mensajeDeError(e, 'No se pudo cargar el vehículo')
  } finally {
    cargando.value = false
  }
}

const cambiarActivo = () => {
  const activar = !v.value.activo
  $q.dialog({
    title: activar ? 'Activar vehículo' : 'Desactivar vehículo',
    message: activar
      ? `${v.value.placa} volverá a aparecer en la app.`
      : `${v.value.placa} dejará de aparecer en la app para preoperacionales y rondas. Su historial se conserva.`,
    cancel: { label: 'Cancelar', flat: true },
    ok: { label: activar ? 'Activar' : 'Desactivar', color: activar ? 'positive' : 'negative' },
  }).onOk(async () => {
    try {
      await api.patch(`/vehiculos/${v.value.id}/${activar ? 'activar' : 'desactivar'}`)
      cargar()
    } catch (e) {
      $q.notify({ type: 'negative', message: mensajeDeError(e) })
    }
  })
}

// --- Documentos: fecha (PUT vehículo) y/o archivo (URL firmada + confirmar) ---
const CAMPO_VENCE = { soat: 'soatVence', tecnomecanica: 'tecnomecanicaVence', poliza: 'polizaVence' }
const dialogoDoc = ref(false)
const doc = reactive({ tipo: 'soat', vence: '', venceOriginal: '', archivo: null, guardando: false })

const abrirDocumento = (tipo) => {
  doc.tipo = tipo
  doc.vence = v.value.documentos[tipo].vence ?? ''
  doc.venceOriginal = doc.vence
  doc.archivo = null
  dialogoDoc.value = true
}

const rechazado = () => $q.notify({ type: 'warning', message: 'El archivo debe pesar menos de 10 MB' })

const guardarDocumento = async () => {
  doc.guardando = true
  try {
    if (doc.archivo) {
      const extension = doc.archivo.name.split('.').pop().toLowerCase().replace('jpeg', 'jpg')
      const { data: subida } = await api.post(`/vehiculos/${v.value.id}/documentos/${doc.tipo}/url-subida`, { extension })
      await subirConUrlFirmada(subida.signedUrl, doc.archivo, subida.contentType)
      await api.put(`/vehiculos/${v.value.id}/documentos/${doc.tipo}`, { path: subida.path, vence: doc.vence || null })
    } else {
      await api.put(`/vehiculos/${v.value.id}`, { [CAMPO_VENCE[doc.tipo]]: doc.vence || null })
    }
    dialogoDoc.value = false
    $q.notify({ type: 'positive', message: `${DOCUMENTOS[doc.tipo]} actualizado` })
    cargar()
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, e.message || 'No se pudo guardar el documento') })
  } finally {
    doc.guardando = false
  }
}

onMounted(cargar)

defineOptions({ name: 'VehiculoDetallePage' })
</script>
