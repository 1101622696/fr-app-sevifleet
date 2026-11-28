import { ref, watch, onUnmounted, unref } from 'vue'
import { leerArchivo } from 'src/services/archivosLocales'

// Muestra una foto guardada en el celular: lee el archivo y crea una URL temporal.
// La URL se libera al cambiar de archivo o al salir de la pantalla.
export default function useVistaPrevia(rutaRef, tipo = 'image/jpeg') {
  const url = ref(null)

  const liberar = () => {
    if (url.value) URL.revokeObjectURL(url.value)
    url.value = null
  }

  watch(
    () => unref(rutaRef),
    async (ruta) => {
      liberar()
      if (!ruta) return
      const blob = await leerArchivo(ruta, tipo)
      if (blob && unref(rutaRef) === ruta) url.value = URL.createObjectURL(blob)
    },
    { immediate: true },
  )

  onUnmounted(liberar)
  return url
}
