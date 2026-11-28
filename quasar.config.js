// Configuración de Quasar
// https://v2.quasar.dev/quasar-cli-vite/quasar-config-file

import { defineConfig } from '#q-app/wrappers'

// URL del backend. En desarrollo apunta a tu backend local; en el build, a Render.
// Para probar en un celular contra tu PC, pasa la IP de tu red:
//   PowerShell:  $env:API_URL="http://192.168.1.50:4000"; quasar dev -m capacitor -T android
const API_PRODUCCION = 'https://backend-preoperacional.onrender.com'

export default defineConfig((ctx) => {
  return {
    // El orden importa: axios instala los interceptores, sesion restaura la sesión,
    // sincronizacion abre la base local, carga los catálogos y arranca la cola,
    // y ronda reconfigura el GPS (y retoma una ronda en curso)
    boot: ['axios', 'sesion', 'sincronizacion', 'ronda'],

    css: ['app.scss'],

    extras: ['line-awesome', 'roboto-font', 'material-icons'],

    build: {
      target: {
        browser: ['es2022', 'firefox115', 'chrome115', 'safari14'],
        node: 'node20',
      },

      // hash: funciona igual en el APK y en el panel web estático de Render (sin reglas de reescritura)
      vueRouterMode: 'hash',

      env: {
        API_URL: process.env.API_URL || (ctx.dev ? 'http://localhost:4000' : API_PRODUCCION),
      },

      vitePlugins: [
        [
          'vite-plugin-checker',
          {
            eslint: {
              lintCommand: 'eslint -c ./eslint.config.js "./src*/**/*.{js,mjs,cjs,vue}"',
              useFlatConfig: true,
            },
          },
          { server: false },
        ],
      ],
    },

    devServer: {
      open: true,
    },

    framework: {
      config: {
        notify: {
          position: 'top',
          timeout: 3000,
          actions: [{ icon: 'close', color: 'white' }],
        },
      },
      lang: 'es',
      plugins: ['Dialog', 'Notify', 'Loading'],
    },

    animations: [],

    capacitor: {
      hideSplashscreen: true,
    },
  }
})
