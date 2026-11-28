<template>
  <q-dialog :model-value="modelValue" @update:model-value="(v) => emit('update:modelValue', v)">
    <q-card style="width: 560px; max-width: 95vw">
      <q-card-section class="text-h6">{{ vehiculo ? `Editar ${vehiculo.placa}` : 'Nuevo vehículo' }}</q-card-section>
      <q-form @submit.prevent="guardar">
        <q-card-section class="row q-col-gutter-md">
          <q-input
            v-model="form.placa"
            class="col-6"
            outlined
            label="Placa"
            maxlength="7"
            :rules="[(v) => /^[A-Z0-9]{5,7}$/.test(norm(v)) || 'Placa inválida (ej. ABC123 o ABC12D)']"
            @update:model-value="(v) => (form.placa = norm(v))"
          />
          <q-select v-model="form.tipo" class="col-6" outlined emit-value map-options label="Tipo" :options="TIPOS_VEHICULO" />
          <q-input v-model="form.marca" class="col-6" outlined label="Marca" maxlength="60" />
          <q-input v-model="form.modelo" class="col-6" outlined label="Modelo / línea" maxlength="60" />
          <q-select v-model="form.tipoPropiedad" class="col-6" outlined emit-value map-options label="Propiedad" :options="PROPIEDADES" />
          <q-select v-model="form.sucursalId" class="col-6" outlined clearable emit-value map-options label="Sucursal" :options="opcionesSucursal()" />
          <q-input
            v-model.number="form.kmProximoMantenimiento"
            class="col-6"
            outlined
            type="number"
            min="0"
            label="Km próximo mantenimiento"
            hint="Se compara con el kilometraje de los preoperacionales"
          />
          <div class="col-6 flex items-center">
            <q-toggle v-model="form.tieneGpsFisico" label="Tiene GPS físico (WebFleet)" />
          </div>
          <div class="col-12 text-caption text-grey-7">
            Las motos <b>sin</b> GPS físico registran la ronda con la app. Los vencimientos de documentos se cargan en el detalle del vehículo.
          </div>
        </q-card-section>
        <q-card-actions align="right">
          <q-btn v-close-popup flat no-caps label="Cancelar" />
          <q-btn type="submit" unelevated no-caps color="primary" label="Guardar" :loading="guardando" />
        </q-card-actions>
      </q-form>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import useSucursales from 'src/composables/useSucursales'
import { TIPOS_VEHICULO, PROPIEDADES } from 'src/utils/vehiculos'
import { mensajeDeError } from 'src/utils/errores'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  vehiculo: { type: Object, default: null }, // null = nuevo
})
const emit = defineEmits(['update:modelValue', 'guardado'])

const $q = useQuasar()
const { cargar: cargarSucursales, opciones: opcionesSucursal } = useSucursales()

const norm = (v) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
const vacio = () => ({ placa: '', tipo: 'moto', marca: '', modelo: '', tipoPropiedad: 'empresa', sucursalId: null, kmProximoMantenimiento: null, tieneGpsFisico: false })
const form = ref(vacio())
const guardando = ref(false)

watch(
  () => props.modelValue,
  (abierto) => {
    if (!abierto) return
    cargarSucursales()
    const v = props.vehiculo
    form.value = v
      ? {
          placa: v.placa,
          tipo: v.tipo,
          marca: v.marca ?? '',
          modelo: v.modelo ?? '',
          tipoPropiedad: v.tipoPropiedad,
          sucursalId: v.sucursal?.id ?? null,
          kmProximoMantenimiento: v.mantenimiento?.kmProximo ?? null,
          tieneGpsFisico: v.tieneGpsFisico,
        }
      : vacio()
  },
)

const guardar = async () => {
  guardando.value = true
  try {
    const cuerpo = {
      ...form.value,
      marca: form.value.marca.trim() || null,
      modelo: form.value.modelo.trim() || null,
      kmProximoMantenimiento: form.value.kmProximoMantenimiento === '' ? null : form.value.kmProximoMantenimiento,
    }
    const { data } = props.vehiculo ? await api.put(`/vehiculos/${props.vehiculo.id}`, cuerpo) : await api.post('/vehiculos', cuerpo)
    $q.notify({ type: 'positive', message: props.vehiculo ? 'Vehículo actualizado' : `Vehículo ${cuerpo.placa} creado` })
    emit('guardado', data)
    emit('update:modelValue', false)
  } catch (e) {
    $q.notify({ type: 'negative', message: mensajeDeError(e, 'No se pudo guardar') })
  } finally {
    guardando.value = false
  }
}

defineOptions({ name: 'DialogoVehiculo' })
</script>
