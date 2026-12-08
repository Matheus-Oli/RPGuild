/**
 * Origem da API, sem a barra no fim. Vazia (padrão): URLs relativas (`/api/...` e `/hubs/...`), no mesmo endereço do site.
 * Em desenvolvimento o proxy do Vite leva essas rotas para a API local; em produção, o Cloudflare Pages repassa para a VM.
 */
export const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')
