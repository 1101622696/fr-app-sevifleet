import { defineBoot } from '#q-app/wrappers'
import { App } from '@capacitor/app'
import { useRondaStore } from 'src/stores/ronda'
import { esNativo } from 'src/utils/plataforma'

// El plugin de GPS exige configurarse (ready) en CADA arranque, incluso si Android
// abrió la app en segundo plano por un reinicio. Aquí también se retoma una ronda en curso.
export default defineBoot(async ({ store }) => {
  const ronda = useRondaStore(store)
  try {
    await ronda.iniciar()
  } catch (error) {
    console.error('No se pudo preparar el GPS:', error)
  }

  if (esNativo) App.addListener('resume', () => ronda.actualizarPendientes())
})
