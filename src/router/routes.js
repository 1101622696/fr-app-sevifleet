// meta.publica: no requiere sesión
// meta.roles: roles que pueden entrar (sin roles = cualquier usuario con sesión)
// El administrador puede entrar a TODO, incluida la vista de conductor (también maneja).

const routes = [
  { path: '/', redirect: '/login' },

  {
    path: '/login',
    component: () => import('pages/LoginPage.vue'),
    meta: { publica: true },
  },
  {
    path: '/actualizar',
    component: () => import('pages/ActualizarAppPage.vue'),
    meta: { publica: true },
  },
  {
    path: '/privacidad',
    component: () => import('pages/PrivacidadPage.vue'),
    meta: { publica: true },
  },
  {
    path: '/cambiar-password-inicial',
    component: () => import('pages/CambioPasswordInicialPage.vue'),
    meta: { publica: true, cambioPassword: true },
  },

  // --- Vista de conductor (APK): la usan conductores y administradores ---
  {
    path: '/app',
    component: () => import('layouts/ConductorLayout.vue'),
    children: [
      { path: '', name: 'inicio', component: () => import('pages/conductor/InicioPage.vue') },
      { path: 'perfil', name: 'perfil', component: () => import('pages/PerfilPage.vue') },
      { path: 'sincronizacion', name: 'sincronizacion', component: () => import('pages/conductor/SincronizacionPage.vue') },
      { path: 'preoperacional', name: 'preoperacional', component: () => import('pages/conductor/PreoperacionalPage.vue') },
      { path: 'historial', name: 'historial', component: () => import('pages/conductor/HistorialPage.vue') },
      { path: 'preoperacionales/:id', name: 'preoperacional-detalle', component: () => import('pages/conductor/PreoperacionalDetallePage.vue') },
      { path: 'solicitudes', name: 'solicitudes', component: () => import('pages/conductor/SolicitudesPage.vue') },
      { path: 'ronda', name: 'ronda', component: () => import('pages/conductor/RondaPage.vue') },
      { path: 'configurar-celular', name: 'configurar-celular', component: () => import('pages/conductor/ConfigurarCelularPage.vue') },
    ],
  },

  // --- Panel de administración (web) ---
  {
    path: '/admin',
    component: () => import('layouts/AdminLayout.vue'),
    meta: { roles: ['administrador'] },
    children: [
      { path: '', name: 'tablero', component: () => import('pages/admin/TableroPage.vue') },
      { path: 'perfil', name: 'perfil-admin', component: () => import('pages/PerfilPage.vue') },
      { path: 'mapa', name: 'mapa-en-vivo', component: () => import('pages/admin/MapaEnVivoPage.vue') },
      { path: 'alertas', name: 'alertas', component: () => import('pages/admin/AlertasPage.vue') },
      { path: 'preoperacionales', name: 'admin-preoperacionales', component: () => import('pages/admin/PreoperacionalesPage.vue') },
      // El mismo detalle que ve el conductor (el backend deja al admin ver cualquiera)
      { path: 'preoperacionales/:id', name: 'admin-preoperacional-detalle', component: () => import('pages/conductor/PreoperacionalDetallePage.vue') },
      { path: 'rondas', name: 'admin-rondas', component: () => import('pages/admin/RondasPage.vue') },
      { path: 'rondas/:id', name: 'admin-ronda-detalle', component: () => import('pages/admin/RondaDetallePage.vue') },
      { path: 'solicitudes', name: 'admin-solicitudes', component: () => import('pages/admin/SolicitudesPage.vue') },
      { path: 'analisis', name: 'admin-analisis', component: () => import('pages/admin/AnalisisPage.vue') },
      { path: 'vehiculos', name: 'admin-vehiculos', component: () => import('pages/admin/VehiculosPage.vue') },
      { path: 'vehiculos/reportes', name: 'admin-vehiculos-reportes', component: () => import('pages/admin/ReportesVehiculosPage.vue') },
      { path: 'vehiculos/:id(\\d+)', name: 'admin-vehiculo-detalle', component: () => import('pages/admin/VehiculoDetallePage.vue') },
      { path: 'usuarios', name: 'admin-usuarios', component: () => import('pages/admin/UsuariosPage.vue') },
      { path: 'sistema', name: 'admin-sistema', component: () => import('pages/admin/SistemaPage.vue') },
    ],
  },

  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue'),
    meta: { publica: true },
  },
]

export default routes
