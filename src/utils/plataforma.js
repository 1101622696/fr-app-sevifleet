import { Capacitor } from '@capacitor/core'

// true en el APK (Android), false en el navegador (panel web y desarrollo)
export const esNativo = Capacitor.isNativePlatform()
