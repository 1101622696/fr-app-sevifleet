import { createApp } from 'vue'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import { createPinia } from 'pinia'
import { Quasar, Notify } from 'quasar'
import App from './App.vue'
import router from './router'
import axios from 'axios'
import '@quasar/extras/material-icons/material-icons.css'
import Swal from 'sweetalert2'
import { useAuthStore } from './stores/auth'

axios.defaults.baseURL = 'https://backend-preoperacional.onrender.com'

// --- Pinia y app se crean PRIMERO, para que los stores existan antes de usarlos en interceptores ---
const pinia = createPinia()
pinia.use(piniaPluginPersistedstate)
const myApp = createApp(App)
myApp.use(pinia)
myApp.use(router)
myApp.use(Quasar, {
  plugins: { Notify },
  config: {
    notify: {
      position: 'top',
      timeout: 2500,
      textColor: 'white',
      actions: [{ icon: 'close', color: 'white' }],
      color: 'red',
    },
  },
})

// --- Interceptores ---
let requestsPending = 0

axios.interceptors.request.use((request) => {
  requestsPending++
  if (requestsPending === 1) {
    Swal.fire({
      didOpen: () => Swal.showLoading(),
      allowOutsideClick: false,
    })
  }
  return request
})

axios.interceptors.response.use(
  (response) => {
    requestsPending--
    if (requestsPending === 0) Swal.close()
    return response
  },
  async (error) => {
    requestsPending--
    if (requestsPending === 0) Swal.close()

    const originalRequest = error.config
    const esRutaAuth = originalRequest?.url?.includes('/auth/')

    // Access token vencido en medio del uso normal -> intenta refrescar UNA vez y reintenta
    if (error.response?.status === 401 && !originalRequest._retry && !esRutaAuth) {
      originalRequest._retry = true
      const authStore = useAuthStore()
      const refrescado = await authStore.refrescarSesion()
      if (refrescado) {
        originalRequest.headers.Authorization = `Bearer ${authStore.accessToken}`
        return axios(originalRequest)
      }
    }

    // Si de verdad no hay sesión válida, a login
    if (error.response?.status === 401) {
      const authStore = useAuthStore()
      authStore.limpiarSesion()
      router.push('/')
    }

    return Promise.reject(error)
  },
)

// --- Al abrir la app: si hay refreshToken guardado, intenta recuperar sesión ANTES de mostrar nada ---
const authStore = useAuthStore()
authStore.refrescarSesion().finally(() => {
  myApp.mount('#app')
})