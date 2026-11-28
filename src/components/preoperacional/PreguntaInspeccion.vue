<template>
  <q-card flat bordered :class="['pregunta', { 'pregunta--nc': respuesta.valor === 'NC', 'pregunta--sin': !respuesta.valor }]">
    <q-card-section class="q-pb-sm">
      <div class="text-subtitle2">
        {{ pregunta.orden }}. {{ pregunta.titulo }}
        <q-badge v-if="pregunta.critica" color="negative" label="Crítica" class="q-ml-xs" />
      </div>
      <div class="text-caption text-grey-7 q-mt-xs">{{ pregunta.ayuda }}</div>
    </q-card-section>

    <q-card-section class="q-pt-none">
      <q-banner v-if="bloqueo" dense rounded class="bg-red-1 text-negative q-mb-sm">
        <template #avatar><q-icon name="gpp_bad" /></template>
        {{ bloqueo }}
      </q-banner>

      <!-- C / NC / N/A -->
      <div class="row q-col-gutter-sm">
        <div v-for="opcion in opciones" :key="opcion.valor" class="col">
          <q-btn
            class="full-width"
            unelevated
            no-caps
            :color="respuesta.valor === opcion.valor ? VALORES[opcion.valor].color : 'grey-3'"
            :text-color="respuesta.valor === opcion.valor ? 'white' : 'grey-9'"
            :disable="bloqueo && opcion.valor !== 'NC'"
            @click="cambiar({ valor: opcion.valor })"
          >
            <div class="column items-center">
              <span class="text-weight-bold">{{ VALORES[opcion.valor].texto }}</span>
              <span class="text-caption">{{ VALORES[opcion.valor].descripcion }}</span>
            </div>
          </q-btn>
        </div>
      </div>

      <!-- Detalle cuando no cumple -->
      <div v-if="respuesta.valor === 'NC'" class="q-mt-md">
        <div class="text-caption text-weight-medium q-mb-xs">¿Qué falla? (marca al menos uno)</div>
        <q-option-group
          :model-value="respuesta.componentes ?? []"
          :options="pregunta.componentes.map((c) => ({ label: c, value: c }))"
          type="checkbox"
          dense
          color="negative"
          @update:model-value="(componentes) => cambiar({ componentes })"
        />
        <q-input
          :model-value="respuesta.nota ?? ''"
          class="q-mt-sm"
          type="textarea"
          autogrow
          outlined
          dense
          maxlength="300"
          label="Describe la falla (opcional)"
          @update:model-value="(nota) => cambiar({ nota })"
        />
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import { computed } from 'vue'
import { VALORES } from 'src/utils/preoperacional'

const props = defineProps({
  pregunta: { type: Object, required: true },
  modelValue: { type: Object, default: () => ({}) },
  // Texto si el sistema obliga NC (documentos vencidos). Bloquea C y N/A.
  bloqueo: { type: String, default: null },
})
const emit = defineEmits(['update:modelValue'])

const respuesta = computed(() => props.modelValue ?? {})
const opciones = computed(() =>
  ['C', 'NC', 'NA'].filter((v) => v !== 'NA' || props.pregunta.permiteNA !== false).map((valor) => ({ valor })),
)

const cambiar = (cambios) => {
  const nueva = { componentes: [], nota: '', ...respuesta.value, ...cambios }
  if (nueva.valor !== 'NC') {
    nueva.componentes = []
    nueva.nota = ''
  }
  emit('update:modelValue', nueva)
}

defineOptions({ name: 'PreguntaInspeccion' })
</script>

<style scoped>
.pregunta--nc {
  border-color: var(--q-negative);
}
.pregunta--sin {
  border-left: 4px solid #f59e0b;
}
</style>
