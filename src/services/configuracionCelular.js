import { Preferences } from '@capacitor/preferences'

// Guarda que el usuario ya aceptó el aviso de ubicación y pasó por los ajustes de batería.
// Es del celular (no del usuario): si otra persona entra en el mismo celular, no se repite.
const CLAVE_AVISO = 'aviso_ubicacion_aceptado'
const CLAVE_CONFIGURADO = 'celular_configurado'

export const avisoUbicacionAceptado = async () => (await Preferences.get({ key: CLAVE_AVISO })).value === 'si'
export const aceptarAvisoUbicacion = () => Preferences.set({ key: CLAVE_AVISO, value: 'si' })

export const celularYaConfigurado = async () => (await Preferences.get({ key: CLAVE_CONFIGURADO })).value === 'si'
export const marcarCelularConfigurado = () => Preferences.set({ key: CLAVE_CONFIGURADO, value: 'si' })
