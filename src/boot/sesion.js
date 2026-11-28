import { defineBoot } from '#q-app/wrappers'
import { App } from '@capacitor/app'
import { Network } from '@capacitor/network'
import { useAuthStore } from 'src/stores/auth'
import { esNativo } from 'src/utils/plataforma'

// Restaura la sesión ANTES de montar la app: el conductor que ya había entrado
// no ve el login. Sin señal, entra en modo sin conexión con su perfil guardado.
export default defineBoot(async ({ store }) => {
  const auth = useAuthStore(store)
  await auth.iniciar()

  // Si está en modo sin conexión, renueva la sesión cuando vuelva la señal
  // o cuando la app vuelva al primer plano
  const reintentar = () => {
    if (auth.modoSinConexion) auth.refrescar()
  }

  Network.addListener('networkStatusChange', (estado) => {
    if (estado.connected) reintentar()
  })
  if (esNativo) App.addListener('resume', reintentar)
})
