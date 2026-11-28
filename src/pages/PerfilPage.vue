<template>
  <q-page class="q-pa-md">
    <div class="column q-gutter-md" style="max-width: 560px; margin: 0 auto">
      <!-- Datos -->
      <q-card flat bordered>
        <q-card-section>
          <div class="text-h6">Mi perfil</div>
        </q-card-section>
        <q-separator />
        <q-list>
          <q-item v-for="dato in datos" :key="dato.etiqueta">
            <q-item-section>
              <q-item-label caption>{{ dato.etiqueta }}</q-item-label>
              <q-item-label>{{ dato.valor || '—' }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
        <q-card-section v-if="auth.modoSinConexion" class="text-caption text-grey-7">
          Sin conexión: se muestran los datos guardados en el celular.
        </q-card-section>
      </q-card>

      <!-- Cambio de contraseña -->
      <q-card flat bordered>
        <q-card-section>
          <div class="text-subtitle1 text-weight-medium">Cambiar contraseña</div>
          <div class="text-caption text-grey-7">Se cerrará tu sesión en los demás dispositivos.</div>
        </q-card-section>
        <q-form @submit.prevent="cambiarPassword">
          <q-card-section class="q-gutter-sm">
            <q-input v-model="actual" type="password" label="Contraseña actual" outlined dense autocomplete="current-password" />
            <q-input
              v-model="nueva"
              type="password"
              label="Contraseña nueva"
              outlined
              dense
              autocomplete="new-password"
              :error="intentado && errores.length > 0"
              :error-message="errores[0]"
              :hint="REGLAS_PASSWORD.join(' · ')"
            />
          </q-card-section>
          <q-card-actions align="right" class="q-px-md q-pb-md">
            <q-btn
              type="submit"
              unelevated
              no-caps
              color="primary"
              label="Cambiar contraseña"
              :loading="cambiando"
              :disable="auth.modoSinConexion"
            />
          </q-card-actions>
        </q-form>
      </q-card>

      <q-btn outline no-caps color="negative" icon="logout" label="Cerrar sesión" @click="salir" />
    </div>
  </q-page>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { api } from 'src/services/api'
import { useAuthStore } from 'src/stores/auth'
import { REGLAS_PASSWORD, erroresPassword } from 'src/utils/password'
import { mensajeDeError } from 'src/utils/errores'
import useSalir from 'src/composables/useSalir'

const $q = useQuasar()
const auth = useAuthStore()
const { salir } = useSalir()

const perfil = ref(null)
const actual = ref('')
const nueva = ref('')
const intentado = ref(false)
const cambiando = ref(false)

const p = computed(() => perfil.value ?? auth.usuario ?? {})
const datos = computed(() => [
  { etiqueta: 'Nombre', valor: p.value.nombre },
  { etiqueta: 'Cédula', valor: p.value.cedula },
  { etiqueta: 'Correo', valor: p.value.email },
  { etiqueta: 'Teléfono', valor: p.value.telefono },
  { etiqueta: 'Cargo', valor: p.value.cargo },
  { etiqueta: 'Rol', valor: p.value.rol === 'administrador' ? 'Administrador' : 'Conductor' },
])

const errores = computed(() => erroresPassword(nueva.value, p.value.cedula))

onMounted(async () => {
  if (auth.modoSinConexion) return
  try {
    const { data } = await api.get('/usuarios/perfil/me')
    perfil.value = data
  } catch {
    // sin red: se quedan los datos guardados
  }
})

const cambiarPassword = async () => {
  intentado.value = true
  if (!actual.value || errores.value.length > 0) return

  cambiando.value = true
  try {
    await auth.cambiarPassword(actual.value, nueva.value)
    $q.notify({ type: 'positive', message: 'Contraseña actualizada' })
    actual.value = ''
    nueva.value = ''
    intentado.value = false
  } catch (error) {
    $q.notify({ type: 'negative', message: mensajeDeError(error, 'No se pudo cambiar la contraseña') })
  } finally {
    cambiando.value = false
  }
}

defineOptions({ name: 'PerfilPage' })
</script>
