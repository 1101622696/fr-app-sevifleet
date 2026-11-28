import { api } from 'src/services/api'

// Descarga un archivo protegido (CSV del backend) con el token de la sesión.
// Un <a href> no sirve: no lleva el encabezado Authorization.
export const descargar = async (url, { params, nombre } = {}) => {
  const resp = await api.get(url, { params, responseType: 'blob' })
  const disposicion = resp.headers['content-disposition'] ?? ''
  const nombreServidor = /filename="?([^";]+)"?/.exec(disposicion)?.[1]
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(resp.data)
  enlace.download = nombre ?? nombreServidor ?? 'archivo.csv'
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(enlace.href), 10000)
}
