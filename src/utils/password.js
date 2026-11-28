// Mismas reglas que el backend (auth.service: validarPasswordNueva).
// Se validan aquí para avisar antes de enviar; el backend vuelve a validar.
export const REGLAS_PASSWORD = [
  'Mínimo 8 caracteres',
  'Al menos una letra y un número',
  'No puede contener tu cédula',
]

export const erroresPassword = (password, cedula) => {
  const texto = password ?? ''
  const errores = []
  if (texto.length < 8) errores.push(REGLAS_PASSWORD[0])
  if (!/[A-Za-z]/.test(texto) || !/\d/.test(texto)) errores.push(REGLAS_PASSWORD[1])
  if (cedula && texto.toUpperCase().includes(String(cedula).toUpperCase())) errores.push(REGLAS_PASSWORD[2])
  return errores
}
