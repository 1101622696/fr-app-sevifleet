<template>
  <div class="firma">
    <canvas
      ref="lienzo"
      class="firma__lienzo"
      @pointerdown="empezar"
      @pointermove="mover"
      @pointerup="terminar"
      @pointerleave="terminar"
      @pointercancel="terminar"
    />
    <div class="firma__linea" />
    <div class="row items-center justify-between q-mt-xs">
      <span class="text-caption text-grey-7">Firma con el dedo dentro del recuadro</span>
      <q-btn flat dense no-caps size="sm" icon="backspace" label="Borrar" @click="limpiar" />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const emit = defineEmits(['cambio'])

const lienzo = ref(null)
let ctx = null
let dibujando = false
let ultimo = null
let vacia = true

// El canvas se dibuja a la densidad real de la pantalla para que la firma no salga borrosa
const ajustarTamano = () => {
  const canvas = lienzo.value
  const ratio = window.devicePixelRatio || 1
  const { width, height } = canvas.getBoundingClientRect()
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  ctx = canvas.getContext('2d')
  ctx.scale(ratio, ratio)
  ctx.lineWidth = 2.5
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = '#111827'
  vacia = true
}

const punto = (e) => {
  const r = lienzo.value.getBoundingClientRect()
  return { x: e.clientX - r.left, y: e.clientY - r.top }
}

const empezar = (e) => {
  e.preventDefault()
  lienzo.value.setPointerCapture?.(e.pointerId)
  dibujando = true
  ultimo = punto(e)
}

const mover = (e) => {
  if (!dibujando) return
  e.preventDefault()
  const actual = punto(e)
  ctx.beginPath()
  ctx.moveTo(ultimo.x, ultimo.y)
  ctx.lineTo(actual.x, actual.y)
  ctx.stroke()
  ultimo = actual
  if (vacia) {
    vacia = false
    emit('cambio', true)
  }
}

const terminar = () => {
  dibujando = false
}

const limpiar = () => {
  const canvas = lienzo.value
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.restore()
  vacia = true
  emit('cambio', false)
}

const estaVacia = () => vacia

// PNG con fondo blanco (se ve bien en el PDF y en cualquier visor)
const obtenerBlob = () =>
  new Promise((resolve) => {
    const origen = lienzo.value
    const copia = document.createElement('canvas')
    copia.width = origen.width
    copia.height = origen.height
    const c = copia.getContext('2d')
    c.fillStyle = '#ffffff'
    c.fillRect(0, 0, copia.width, copia.height)
    c.drawImage(origen, 0, 0)
    copia.toBlob((blob) => resolve(blob), 'image/png')
  })

onMounted(() => {
  ajustarTamano()
  window.addEventListener('resize', ajustarTamano)
})
onUnmounted(() => window.removeEventListener('resize', ajustarTamano))

defineExpose({ limpiar, estaVacia, obtenerBlob })
defineOptions({ name: 'FirmaPad' })
</script>

<style scoped>
.firma__lienzo {
  width: 100%;
  height: 180px;
  background: #fff;
  border: 1px solid #d1d5db;
  border-radius: 8px;
  touch-action: none; /* evita que la pantalla se desplace mientras firma */
}
.firma__linea {
  height: 1px;
  background: #9ca3af;
  margin: -40px 24px 39px;
  pointer-events: none;
}
</style>
