import { z } from 'zod'

/** Versão atual do `data` da ficha de Fabula Ultima (o formato real chega com o motor). */
export const VERSAO = 1

const esquema = z.object({
  version: z.literal(VERSAO).catch(VERSAO),
  system: z.literal('fu').catch('fu'),
})

/** O `data` da ficha de Fabula Ultima. Por enquanto só o cabeçalho: a ficha está em construção. */
export type DadosFu = z.infer<typeof esquema>

/** Lê o `data` da API. Nunca quebra: o que não bate vira o padrão. */
export function lerDados(bruto: unknown): DadosFu {
  return esquema.parse(typeof bruto === 'object' && bruto !== null ? bruto : {})
}

export const dadosIniciais = (): DadosFu => lerDados({})
