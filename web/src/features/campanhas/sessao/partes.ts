import { useCallback, useState } from 'react'
import { gravarJson, lerJson } from '@/lib/armazenamento'

/** As partes do Modo sessão, na ordem em que aparecem da esquerda para a direita. O `lado` junta o chat e os documentos. */
export const COLUNAS = ['ficha', 'mapa', 'lado', 'bandeja'] as const
export type IdDaColuna = (typeof COLUNAS)[number]
export type IdDaParte = 'ficha' | 'mapa' | 'chat' | 'documentos' | 'bandeja' | 'musica'

const CHAVE = 'rpguild-modo-sessao'

/** A largura de cada coluna, em px. O mapa não tem: ele fica com o que sobra. */
export const LARGURA_PADRAO: Record<IdDaColuna, number> = {
  ficha: 400,
  mapa: 400,
  lado: 380,
  bandeja: 400,
}
export const LARGURA_MINIMA = 280
export const LARGURA_MAXIMA = 760

interface Preferencias {
  escondidas: IdDaParte[]
  larguras: Partial<Record<IdDaColuna, number>>
  /** A ficha que a pessoa escolheu, por campanha (quando tem mais de uma). */
  fichas: Record<string, string>
  /** O documento que ficou aberto, por campanha. */
  documentos: Record<string, string | null>
  /** A altura do chat quando os documentos estão embaixo dele, em px. */
  alturaDoChat: number | null
}

/** Num notebook não cabe tudo de uma vez: o chat e os documentos começam escondidos. */
const TELA_LARGA = 1600

const padrao = (): Preferencias => ({
  escondidas: window.innerWidth < TELA_LARGA ? ['chat', 'documentos'] : [],
  larguras: {},
  fichas: {},
  documentos: {},
  alturaDoChat: null,
})

/** O que cada pessoa escondeu e o tamanho que deu a cada parte (fica no navegador e vale para todas as campanhas). */
export function usePreferenciasDaSessao() {
  const [preferencias, setPreferencias] = useState<Preferencias>(() => ({
    ...padrao(),
    ...lerJson<Partial<Preferencias>>(CHAVE, {}),
  }))

  const mudar = useCallback((mudanca: (p: Preferencias) => Partial<Preferencias>) => {
    setPreferencias((p) => {
      const novas = { ...p, ...mudanca(p) }
      gravarJson(CHAVE, novas)
      return novas
    })
  }, [])

  return { ...preferencias, mudar }
}
