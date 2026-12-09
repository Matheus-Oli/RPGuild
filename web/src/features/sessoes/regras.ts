import { z } from 'zod'
import { ApiError, isApiError } from '@/lib/api/problem'

export const TITULO_MAXIMO = 120
export const DESCRICAO_MAXIMA = 2000
export const RESUMO_MAXIMO = 4000

/** A duração é livre, nos limites da API: de 30 min a 12 h. */
export const DURACAO_MINIMA_EM_MIN = 30
export const DURACAO_MAXIMA_EM_MIN = 720
export const DURACAO_PADRAO_EM_MIN = 180
/** Os minutos do seletor, de 15 em 15. */
export const MINUTOS_DA_DURACAO = [0, 15, 30, 45]

/** A duração da API nos dois campos do formulário ("3" e "30" para 210 min). */
export const camposDaDuracao = (min: number) => ({
  durationH: String(Math.floor(min / 60)),
  durationM: String(min % 60),
})

/** Os dois campos do formulário em minutos (NaN se as horas não forem um número inteiro). */
export function minutosDaDuracao(horas: string, minutos: string): number {
  const h = horas.trim() === '' ? 0 : Number(horas)
  const m = Number(minutos)
  return Number.isInteger(h) && Number.isInteger(m) ? h * 60 + m : Number.NaN
}

/** "2 h", "1 h 30", "45 min". */
export function rotuloDaDuracao(min: number): string {
  if (min < 60) return `${min} min`
  const horas = Math.floor(min / 60)
  const resto = min % 60
  return resto ? `${horas} h ${String(resto).padStart(2, '0')}` : `${horas} h`
}

export const esquemaDaSessao = z
  .object({
    campaignId: z.string(),
    title: z
      .string()
      .trim()
      .min(1, 'Informe o título da sessão.')
      .max(TITULO_MAXIMO, `Use até ${TITULO_MAXIMO} caracteres.`),
    date: z.string().min(1, 'Escolha a data.'),
    time: z.string().min(1, 'Informe o horário de início.'),
    durationH: z.string(),
    durationM: z.string(),
    description: z.string().max(DESCRICAO_MAXIMA, `Use até ${DESCRICAO_MAXIMA} caracteres.`),
    summary: z.string().max(RESUMO_MAXIMO, `Use até ${RESUMO_MAXIMO} caracteres.`),
  })
  .superRefine((dados, ctx) => {
    const total = minutosDaDuracao(dados.durationH, dados.durationM)
    if (Number.isNaN(total) || total < DURACAO_MINIMA_EM_MIN || total > DURACAO_MAXIMA_EM_MIN) {
      ctx.addIssue({
        code: 'custom',
        path: ['durationH'],
        message: 'A duração vai de 30 min a 12 h.',
      })
    }
  })

export type DadosDoFormulario = z.infer<typeof esquemaDaSessao>

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/**
 * A data e a hora escolhidas (no fuso do navegador) em ISO 8601 com o offset, como a API exige
 * ("2026-12-06" + "20:00" → "2026-12-06T20:00:00-03:00"). `null` se não forem uma data e hora.
 */
export function inicioComOffset(data: string, hora: string): string | null {
  const instante = new Date(`${data}T${hora}`)
  if (Number.isNaN(instante.getTime())) return null
  const offset = -instante.getTimezoneOffset()
  const sinal = offset < 0 ? '-' : '+'
  const horas = doisDigitos(Math.floor(Math.abs(offset) / 60))
  const minutos = doisDigitos(Math.abs(offset) % 60)
  const horaComSegundos = hora.length === 5 ? `${hora}:00` : hora
  return `${data}T${horaComSegundos}${sinal}${horas}:${minutos}`
}

/** O instante da API nos campos de data e hora, no fuso do navegador. */
export function dataEHoraLocais(iso: string): { date: string; time: string } {
  const d = new Date(iso)
  return {
    date: `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`,
    time: `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`,
  }
}

/** Texto vazio vai como null. */
export const textoOuNulo = (texto: string) => (texto.trim() ? texto.trim() : null)

/** Um recusado da extensão `invitees` do 400 (`not_player`, `gm`). */
export interface ConvidadoRecusado {
  userId: string
  reason: string
}

const MOTIVOS: Record<string, string> = {
  not_player: 'não é jogador da campanha',
  gm: 'é o mestre da campanha',
}

export const textoDoMotivoDaSessao = (reason: string) => MOTIVOS[reason] ?? 'não pode ser convidado'

export function recusadosDaSessao(erro: unknown): ConvidadoRecusado[] {
  if (!isApiError(erro)) return []
  const lista = erro.problem.invitees
  return Array.isArray(lista) ? (lista as ConvidadoRecusado[]) : []
}

/** Os erros por campo da API com os nomes do formulário (`start` sob a data, `durationMin` sob a duração). */
export function comNomesDoFormulario(erro: unknown): unknown {
  if (!isApiError(erro) || !erro.problem.errors) return erro
  const errors = Object.fromEntries(
    Object.entries(erro.problem.errors).map(([chave, msgs]) => [
      chave === 'start' ? 'date' : chave === 'durationMin' ? 'durationH' : chave,
      msgs,
    ]),
  )
  return new ApiError({ ...erro.problem, errors })
}
