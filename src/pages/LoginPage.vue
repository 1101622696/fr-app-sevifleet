<template>
  <!-- Diseño original (fondo e inputs con efecto vidrio). Solo cambió la lógica: login por cédula -->
  <div class="todo">
    <div class="body">
      <section>
        <form autocomplete="on" @submit.prevent="iniciar">
          <h1>Inicio</h1>
          <div class="inputbox">
            <input
              v-model.trim="cedula"
              type="text"
              inputmode="numeric"
              autocomplete="username"
              maxlength="15"
              required
            />
            <label>Cédula</label>
          </div>
          <div class="inputbox password-box">
            <input
              v-model="password"
              :type="passwordVisible ? 'text' : 'password'"
              autocomplete="current-password"
              required
            />
            <label>Contraseña</label>
            <i
              :class="['eye-icon', passwordVisible ? 'las la-eye-slash' : 'las la-eye']"
              role="button"
              :aria-label="passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
              @click="passwordVisible = !passwordVisible"
            ></i>
          </div>
          <button type="submit" :disabled="cargando">{{ cargando ? 'Ingresando...' : 'Iniciar' }}</button>
          <div class="register"></div>
          <button type="button" class="btrecuperar" @click="olvidoPassword">¿Olvidaste la contraseña?</button>
        </form>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useAuthStore } from 'src/stores/auth'
import { mensajeDeError } from 'src/utils/errores'

const $q = useQuasar()
const router = useRouter()
const auth = useAuthStore()

const cedula = ref('')
const password = ref('')
const passwordVisible = ref(false)
const cargando = ref(false)

const iniciar = async () => {
  if (!cedula.value || !password.value) {
    $q.notify({ type: 'negative', message: 'La cédula y la contraseña son obligatorias' })
    return
  }

  cargando.value = true
  try {
    const resultado = await auth.login(cedula.value, password.value)
    if (resultado === 'cambio_password') {
      router.replace('/cambiar-password-inicial')
      return
    }
    $q.notify({ type: 'positive', message: `Bienvenido, ${auth.usuario.nombre}` })
    router.replace(auth.rutaInicio)
  } catch (error) {
    $q.notify({ type: 'negative', message: mensajeDeError(error, 'No fue posible iniciar sesión') })
  } finally {
    cargando.value = false
  }
}

// No hay recuperación por correo: muchos conductores no tienen correo.
// El administrador restablece la contraseña desde el panel.
const olvidoPassword = () => {
  $q.dialog({
    title: '¿Olvidaste tu contraseña?',
    message:
      'Comunícate con el área de transportes. Un administrador restablecerá tu contraseña y podrás entrar con tu cédula.',
    ok: { label: 'Entendido', flat: true },
  })
}

defineOptions({ name: 'LoginPage' })
</script>

<style scoped>
.todo {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: 'Poppins', sans-serif;
}

.password-box {
  position: relative;
  display: flex;
  align-items: center;
}

.password-box input {
  width: 100%;
}

.eye-icon {
  cursor: pointer;
  position: absolute;
  right: 10px;
  top: 50%;
  transform: translateY(-50%);
  color: #fff;
  font-size: 1.4rem;
  z-index: 2;
}

.body {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 16px;
  background: url('https://i.postimg.cc/jqP7ssKC/Whats-App-Image-2026-04-18-at-8-53-59-PM.png') no-repeat center;
  background-size: cover;
}

section {
  position: relative;
  width: 100%;
  max-width: 400px;
  background-color: transparent;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-radius: 20px;
  backdrop-filter: blur(55px);
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 2rem 3rem;
}

form {
  width: 100%;
}

.inputbox input {
  width: 100%;
  height: 60px;
  background: transparent;
  border: none;
  outline: none;
  font-size: 1rem;
  padding: 0 35px 0 5px;
  color: #fff;
}

h1 {
  font-size: 2rem;
  color: #fff;
  text-align: center;
}

.inputbox {
  position: relative;
  margin: 30px 0;
  border-bottom: 2px solid #fff;
}

.inputbox label {
  position: absolute;
  top: 50%;
  left: 5px;
  transform: translateY(-50%);
  color: #fff;
  font-size: 1rem;
  pointer-events: none;
  transition: all 0.5s ease-in-out;
}

input:focus ~ label,
input:valid ~ label {
  top: -5px;
}

button {
  width: 100%;
  height: 40px;
  border-radius: 40px;
  background-color: rgba(255, 255, 255, 1);
  border: none;
  outline: none;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 600;
  transition: all 0.4s ease;
}

button:hover {
  background-color: rgba(255, 255, 255, 0.5);
}

button:disabled {
  opacity: 0.7;
  cursor: wait;
}

.register {
  margin: 25px 0 10px;
}

.btrecuperar {
  background-color: rgba(0, 0, 0, 0);
  font-size: medium;
  color: rgb(255, 255, 255);
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
}

.btrecuperar:hover {
  background-color: #ffffff00;
  color: black;
}

@media (max-width: 480px) {
  section {
    padding: 1.5rem 1.5rem;
  }
}
</style>
