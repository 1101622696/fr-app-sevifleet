import { defineStore } from '#q-app/wrappers'
import { createPinia } from 'pinia'

// Quasar crea Pinia desde aquí. Sin plugin de persistencia: los tokens nunca van a
// localStorage. Lo que debe sobrevivir al cierre de la app se guarda a propósito
// (refresh token en el Keystore, perfil en Preferences, datos sin conexión en SQLite).
export default defineStore(() => {
  return createPinia()
})
