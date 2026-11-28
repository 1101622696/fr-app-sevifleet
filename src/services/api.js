import axios from 'axios'

// Cliente único para el backend. Los interceptores (token y refresh) se instalan
// en boot/axios.js. Este archivo no importa stores, para no crear ciclos.
export const api = axios.create({
  baseURL: `${process.env.API_URL}/api`,
  timeout: 20000,
})
