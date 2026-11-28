import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'
import { useRedStore } from 'src/stores/red'
import { useSincronizacionStore } from 'src/stores/sincronizacion'
import { useCatalogosStore } from 'src/stores/catalogos'
import { useRondaStore } from 'src/stores/ronda'

// Cerrar sesión con las advertencias que importan:
// - registros sin enviar: no se pierden, pero solo se envían cuando ESTA persona vuelva a entrar
// - sin señal: para volver a entrar hará falta conexión
export default function useSalir() {
  const $q = useQuasar()
  const router = useRouter()
  const auth = useAuthStore()
  const red = useRedStore()
  const sincronizacion = useSincronizacionStore()
  const catalogos = useCatalogosStore()
  const ronda = useRondaStore()

  const salir = () => {
    // Con ronda en curso no se cierra sesión: primero se finaliza (si no, el GPS seguiría grabando)
    if (ronda.activa) {
      $q.dialog({
        title: 'Tienes una ronda en curso',
        message: `Finaliza la ronda de la moto ${ronda.ronda.placa} antes de cerrar sesión.`,
        ok: { label: 'Ir a la ronda', color: 'primary' },
        cancel: { label: 'Cancelar', flat: true },
      }).onOk(() => router.push('/app/ronda'))
      return
    }

    const avisos = []
    const pendientes = sincronizacion.pendientes.length
    if (pendientes > 0) {
      avisos.push(
        `Tienes ${pendientes} registro(s) sin enviar. No se borran, pero solo se enviarán cuando vuelvas a entrar con tu cédula.`,
      )
    }
    if (!red.conectado || auth.modoSinConexion) {
      avisos.push('Estás sin conexión: para volver a entrar necesitarás señal.')
    }

    $q.dialog({
      title: 'Cerrar sesión',
      message: avisos.length ? avisos.join('<br><br>') : '¿Quieres cerrar tu sesión?',
      html: true,
      cancel: { label: 'Cancelar', flat: true },
      ok: { label: 'Cerrar sesión', color: 'negative' },
    }).onOk(async () => {
      await auth.logout()
      await catalogos.limpiarDatosDeUsuario()
      router.replace('/login')
    })
  }

  return { salir }
}
