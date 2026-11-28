<template>
  <q-layout view="hHh lpR fFf">
  <q-page-container>
    <q-page class="flex flex-center bg-grey-2 q-pa-md">
      <q-card class="full-width" style="max-width: 420px">
        <q-card-section>
          <div class="text-h6">Crea tu contraseña</div>
          <div class="text-body2 text-grey-8 q-mt-xs">
            Hola, {{ auth.usuarioCambio?.nombre }}. Es tu primer ingreso (o un administrador restableció tu
            contraseña). Antes de continuar, elige una contraseña nueva.
          </div>
        </q-card-section>

        <q-form @submit.prevent="guardar">
          <q-card-section class="q-gutter-md">
            <q-input
              v-model="passwordNueva"
              :type="ver ? 'text' : 'password'"
              label="Nueva contraseña"
              outlined
              autocomplete="new-password"
              :error="intentado && errores.length > 0"
              :error-message="errores[0]"
            >
              <template #append>
                <q-icon :name="ver ? 'visibility_off' : 'visibility'" class="cursor-pointer" @click="ver = !ver" />
              </template>
            </q-input>

            <q-input
              v-model="confirmacion"
              :type="ver ? 'text' : 'password'"
              label="Repite la contraseña"
              outlined
              autocomplete="new-password"
              :error="intentado && confirmacion !== passwordNueva"
              error-message="Las contraseñas no coinciden"
            />

            <q-list dense class="text-caption">
              <q-item v-for="regla in REGLAS_PASSWORD" :key="regla" dense class="q-px-none">
                <q-item-section avatar class="q-pr-sm">
                  <q-icon
                    :name="errores.includes(regla) ? 'radio_button_unchecked' : 'check_circle'"
                    :color="errores.includes(regla) ? 'grey-6' : 'positive'"
                    size="18px"
                  />
                </q-item-section>
                <q-item-section>{{ regla }}</q-item-section>
              </q-item>
            </q-list>
          </q-card-section>

          <q-card-actions align="between" class="q-pa-md">
            <q-btn flat no-caps label="Cancelar" color="grey-8" @click="cancelar" />
            <q-btn type="submit" unelevated no-caps color="primary" label="Guardar y entrar" :loading="cargando" />
          </q-card-actions>
        </q-form>
      </q-card>
    </q-page>
  </q-page-container>
  </q-layout>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'
import { REGLAS_PASSWORD, erroresPassword } from 'src/utils/password'
import { mensajeDeError, codigoDeError } from 'src/utils/errores'

const $q = useQuasar()
const router = useRouter()
const auth = useAuthStore()

const passwordNueva = ref('')
const confirmacion = ref('')
const ver = ref(false)
const intentado = ref(false)
const cargando = ref(false)

const errores = computed(() => erroresPassword(passwordNueva.value, auth.usuarioCambio?.cedula))

const guardar = async () => {
  intentado.value = true
  if (errores.value.length > 0 || confirmacion.value !== passwordNueva.value) return

  cargando.value = true
  try {
    await auth.cambiarPasswordInicial(passwordNueva.value)
    $q.notify({ type: 'positive', message: 'Contraseña guardada. ¡Bienvenido!' })
    router.replace(auth.rutaInicio)
  } catch (error) {
    // El token de cambio dura 15 minutos: si venció, hay que volver a entrar
    if (error.response?.status === 401 || codigoDeError(error) === 'CAMBIO_YA_REALIZADO') {
      $q.notify({ type: 'warning', message: 'Tu sesión para cambiar la contraseña venció. Vuelve a ingresar.' })
      cancelar()
      return
    }
    $q.notify({ type: 'negative', message: mensajeDeError(error, 'No se pudo guardar la contraseña') })
  } finally {
    cargando.value = false
  }
}

const cancelar = () => {
  auth.cancelarCambioPassword()
  router.replace('/login')
}

defineOptions({ name: 'CambioPasswordInicialPage' })
</script>
