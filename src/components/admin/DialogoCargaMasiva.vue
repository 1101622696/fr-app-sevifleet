<template>
  <q-dialog :model-value="modelValue" @update:model-value="(v) => emit('update:modelValue', v)">
    <q-card style="width: 640px; max-width: 95vw">
      <q-card-section>
        <div class="text-h6">Carga masiva de vehículos</div>
        <div class="text-body2 text-grey-7">
          Crea los vehículos nuevos y actualiza los existentes (por placa). Las celdas vacías no borran datos.
          Primero se valida el archivo sin guardar nada.
        </div>
      </q-card-section>

      <q-card-section class="q-gutter-md">
        <q-btn flat no-caps color="primary" icon="download" label="Descargar plantilla" :loading="bajando" @click="bajarPlantilla" />
        <q-file v-model="archivo" outlined accept=".csv" label="Archivo CSV" clearable @update:model-value="resultado = null">
          <template #prepend><q-icon name="upload_file" /></template>
        </q-file>
        <div class="text-caption text-grey-7">En Excel: Archivo › Guardar como › CSV UTF-8 (delimitado por comas).</div>
      </q-card-section>

      <!-- Resultado -->
      <q-card-section v-if="resultado">
        <q-banner rounded :class="resultado.simulacion ? 'bg-blue-1' : 'bg-green-1'">
          <div class="text-weight-medium">{{ resultado.simulacion ? 'Validación (todavía no se guardó nada)' : 'Carga terminada' }}</div>
          {{ resultado.filas }} filas · {{ resultado.crear }} {{ resultado.simulacion ? 'por crear' : 'creados' }} ·
          {{ resultado.actualizar }} {{ resultado.simulacion ? 'por actualizar' : 'actualizados' }} · {{ resultado.sinCambios }} sin cambios ·
          <b :class="{ 'text-negative': resultado.errores.length }">{{ resultado.errores.length }} con errores</b>
          <div v-if="resultado.columnasIgnoradas?.length" class="text-caption q-mt-xs">Columnas ignoradas: {{ resultado.columnasIgnoradas.join(', ') }}</div>
        </q-banner>
        <q-markup-table v-if="resultado.errores.length" flat bordered dense class="q-mt-sm" style="max-height: 260px; overflow-y: auto">
          <thead>
            <tr>
              <th class="text-left">Fila</th>
              <th class="text-left">Placa</th>
              <th class="text-left">Problema</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="e in resultado.errores" :key="e.fila">
              <td>{{ e.fila }}</td>
              <td>{{ e.placa }}</td>
              <td style="white-space: normal">{{ e.motivos.join('; ') }}</td>
            </tr>
          </tbody>
        </q-markup-table>
        <div v-if="resultado.simulacion && resultado.errores.length" class="text-caption text-grey-7 q-mt-xs">
          Si confirmas, se guardan las filas correctas y las que tienen error se omiten.
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn v-close-popup flat no-caps label="Cerrar" />
        <q-btn
          v-if="!resultado || !resultado.simulacion"
          unelevated
          no-caps
          color="primary"
          label="Validar archivo"
          :disable="!archivo"
          :loading="procesando"
          @click="enviar(true)"
        />
        <q-btn
          v-else
          unelevated
          no-caps
          color="positive"
          :label="`Confirmar y guardar (${resultado.crear + resultado.actualizar})`"
          :disable="resultado.crear + resultado.actualizar === 0"
          :loading="procesando"
          @click="enviar(false)"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { descargar } from 'src/utils/descargas'
import { mensajeDeError } from 'src/utils/errores'

const props = defineProps({ modelValue: { type: Boolean, default: false } })
const emit = defineEmits(['update:modelValue', 'terminado'])
const $q = useQuasar()

const archivo = ref(null)
const resultado = ref(null)
const procesando = ref(false)
const bajando = ref(false)

watch(
  () => props.modelValue,
  (abierto) => {
    if (abierto) {
      archivo.value = null
      resultado.value = null
    }
  },
)

const bajarPlantilla = async () => {
  bajando.value = true
  try {
    await descargar('/vehiculos/carga-masiva/plantilla', { nombre: 'plantilla_vehiculos.csv' })
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e) })
  } finally {
    bajando.value = false
  }
}

const enviar = async (simular) => {
  procesando.value = true
  try {
    const datos = new FormData()
    datos.append('archivo', archivo.value)
    const { data } = await api.post('/vehiculos/carga-masiva', datos, { params: simular ? { simular: true } : {} })
    resultado.value = data
    if (!simular) emit('terminado', data)
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo procesar el archivo') })
  } finally {
    procesando.value = false
  }
}

defineOptions({ name: 'DialogoCargaMasiva' })
</script>
