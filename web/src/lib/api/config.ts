/** Endereço da API, sem a barra no fim (ex.: http://localhost:5180). */
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:5180').replace(/\/+$/, '')
