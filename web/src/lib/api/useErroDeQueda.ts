import { useServidor } from '@/lib/servidor'
import { ehServidorForaDoAr } from './problem'

/** O erro de carregar é a queda da API: a tela espera (`PaginaEmEspera`) em vez de dizer que falhou. */
export function useErroDeQueda(erro: unknown): boolean {
  const foraDoAr = useServidor((s) => s.motivo !== null)
  return !!erro && (foraDoAr || ehServidorForaDoAr(erro))
}
