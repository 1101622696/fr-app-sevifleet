import { TextToSpeech } from '@capacitor-community/text-to-speech'
import { esNativo } from 'src/utils/plataforma'

// Avisos por voz durante la ronda. Si el celular está conectado por Bluetooth
// (intercomunicador del casco), Android envía el audio allá automáticamente.
export const hablar = async (texto) => {
  if (!esNativo) return
  try {
    await TextToSpeech.speak({ text: texto, lang: 'es-CO', rate: 1.0, volume: 1.0, category: 'playback' })
  } catch {
    try {
      await TextToSpeech.speak({ text: texto, lang: 'es-ES', rate: 1.0, volume: 1.0 })
    } catch (error) {
      console.warn('No se pudo reproducir el aviso de voz:', error)
    }
  }
}
