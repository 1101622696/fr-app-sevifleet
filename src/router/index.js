import { defineRouter } from '#q-app/wrappers'
import { createRouter, createMemoryHistory, createWebHistory, createWebHashHistory } from 'vue-router'
import routes from './routes'
import { useAuthStore } from 'src/stores/auth'

export default defineRouter(function ({ store }) {
  const createHistory = process.env.SERVER
    ? createMemoryHistory
    : process.env.VUE_ROUTER_MODE === 'history'
      ? createWebHistory
      : createWebHashHistory

  const Router = createRouter({
    scrollBehavior: () => ({ left: 0, top: 0 }),
    routes,
    history: createHistory(process.env.VUE_ROUTER_BASE),
  })

  Router.beforeEach((to) => {
    const auth = useAuthStore(store)

    // Pantalla de cambio obligatorio: solo con el token que dio el login
    if (to.meta.cambioPassword) {
      return auth.tokenCambioPassword ? true : '/login'
    }

    // Login con sesión activa: directo al inicio
    if (to.path === '/login' && auth.isAuthenticated) return auth.rutaInicio

    // Rutas que piden la sesión de alguien (todas las rutas con matched de layouts)
    const requiereSesion = to.matched.some((r) => !r.meta.publica)
    if (requiereSesion && !auth.isAuthenticated) return '/login'

    const roles = to.matched.flatMap((r) => r.meta.roles ?? [])
    if (roles.length > 0 && !roles.includes(auth.rol)) return auth.rutaInicio

    return true
  })

  return Router
})
