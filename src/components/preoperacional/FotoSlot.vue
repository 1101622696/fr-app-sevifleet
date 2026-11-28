<template>
  <q-card flat bordered class="foto-slot cursor-pointer" @click="$emit('tomar')">
    <q-img v-if="url" :src="url" :ratio="4 / 3" fit="cover">
      <div class="absolute-bottom text-caption q-pa-xs row items-center no-wrap">
        <q-icon name="check_circle" color="positive" class="q-mr-xs" />
        <span class="ellipsis">{{ etiqueta }}</span>
        <q-space />
        <q-icon name="photo_camera" />
      </div>
    </q-img>
    <div v-else class="foto-slot__vacio column flex-center text-grey-7">
      <q-icon :name="icono" size="22px" />
      <q-icon name="photo_camera" size="34px" class="q-my-xs" />
      <div class="text-caption text-center">{{ etiqueta }}</div>
    </div>
  </q-card>
</template>

<script setup>
import { toRef } from 'vue'
import useVistaPrevia from 'src/composables/useVistaPrevia'

const props = defineProps({
  etiqueta: { type: String, required: true },
  ruta: { type: String, default: null },
  icono: { type: String, default: 'image' },
})
defineEmits(['tomar'])

const url = useVistaPrevia(toRef(props, 'ruta'))

defineOptions({ name: 'FotoSlot' })
</script>

<style scoped>
.foto-slot__vacio {
  aspect-ratio: 4 / 3;
  border: 2px dashed #d1d5db;
  border-radius: 4px;
}
</style>
