import type { Epoca } from '@/lib/api/campanhas'
import type { FormaDeGerar } from '../regrasDaMesa'
import { erroDoNome } from '../../../useCriarFicha'
import type { Caracteristica, DadosCoc } from '../dados'
import type { Ocupacao } from '../ocupacoes'
import {
  caracteristicasFinais,
  faixaDaIdade,
  idCompleto,
  IDADE_MAXIMA,
  IDADE_MINIMA,
  tetoDaPericia,
  normalizarId,
  OCUPACAO_LIVRE,
  ocupacaoDoEstado,
  periciasComPontos,
  pontosDaOcupacao,
  reducaoDevida,
  somaDasReducoes,
  somaDosPontos,
  valorFinal,
  type EstadoDaCriacao,
} from './estado'

/** Os passos do assistente do Call of Cthulhu e o que falta em cada um para liberar o "Próximo". */

export type IdDoPasso =
  | 'caracteristicas'
  | 'idade'
  | 'ocupacao'
  | 'pontosDaOcupacao'
  | 'interesse'
  | 'antecedentes'
  | 'equipamento'
  | 'detalhes'
  | 'resumo'

export const PASSOS: { id: IdDoPasso; titulo: string }[] = [
  { id: 'caracteristicas', titulo: 'Características' },
  { id: 'idade', titulo: 'Idade' },
  { id: 'ocupacao', titulo: 'Ocupação' },
  { id: 'pontosDaOcupacao', titulo: 'Pontos da ocupação' },
  { id: 'interesse', titulo: 'Interesse pessoal' },
  { id: 'antecedentes', titulo: 'Antecedentes' },
  { id: 'equipamento', titulo: 'Equipamento' },
  { id: 'detalhes', titulo: 'Nome e retrato' },
  { id: 'resumo', titulo: 'Resumo' },
]

export interface PropsDoPasso {
  estado: EstadoDaCriacao
  mudar: (mudanca: Partial<EstadoDaCriacao>) => void
  /** A ficha montada até aqui (os números do motor saem dela). */
  ficha: DadosCoc
  /** As características depois da idade (null antes de rolar). */
  finais: Record<Caracteristica, number> | null
  epoca: Epoca
  mestre: boolean
  campanhaId: string
  /** As ocupações criadas pelo mestre; null com a seção Homebrew desligada (sem as duas abas). */
  ocupacoesDaCampanha: { ocupacao: Ocupacao; escondida: boolean }[] | null
  /** O teto das perícias na criação: 99, ou 75 com a regra opcional do limite. */
  maximoDaPericia: number
  /** Como gerar as características (Regras da mesa). */
  forma: FormaDeGerar
}

/** Pendências que só avisam o mestre (NPC) e travam o jogador. */
function travaOuAviso(p: PropsDoPasso, falta: string[]) {
  return p.mestre ? [] : falta
}

export function avisosDaOcupacao(p: PropsDoPasso): string[] {
  const { estado: e, finais } = p
  if (!finais) return []
  const o = ocupacaoDoEstado(e)
  const total = pontosDaOcupacao(o, finais).total
  const gastos = somaDosPontos(e.pontosDaOcupacao)
  const falta: string[] = []
  if (gastos < total) falta.push(`Distribua os ${total - gastos} pontos de ocupação que sobram.`)
  if (o) {
    const nc = valorFinal(e, 'creditRating', finais)
    if (nc < o.credito.min || nc > o.credito.max)
      falta.push(`O Nível de Crédito precisa ficar entre ${o.credito.min} e ${o.credito.max}.`)
  }
  return falta
}

export function avisosDoInteresse(p: PropsDoPasso): string[] {
  const { estado: e, finais } = p
  if (!finais) return []
  const total = finais.int * 2
  const gastos = somaDosPontos(e.pontosDeInteresse)
  return gastos < total ? [`Distribua os ${total - gastos} pontos de interesse que sobram.`] : []
}

/** O que falta no passo (vazio: pode seguir). */
export function pendencias(id: IdDoPasso, p: PropsDoPasso): string[] {
  const { estado: e, finais } = p
  switch (id) {
    case 'caracteristicas':
      return e.rolados
        ? []
        : [p.forma === 'roll' ? 'Role as características.' : 'Defina as oito características.']
    case 'idade': {
      const f = faixaDaIdade(e.idade)
      if (!f) return [`Escolha uma idade entre ${IDADE_MINIMA} e ${IDADE_MAXIMA} anos.`]
      if (e.rolagensDaIdade?.faixa !== f.id) return ['Aplique a idade (rola os dados da faixa).']
      const devida = reducaoDevida(e, f)
      if (somaDasReducoes(e) !== devida)
        return [
          `Tire ${devida} pontos de ${f.reducao.entre.length === 2 ? 'FOR e TAM' : 'FOR, CON e DES'}.`,
        ]
      return []
    }
    case 'ocupacao': {
      if (!e.ocupacao) return ['Escolha uma ocupação.']
      if (e.ocupacao === OCUPACAO_LIVRE)
        return e.nomeDaOcupacao.trim() ? [] : ['Dê um nome à ocupação.']
      if (e.vagas.some((v) => !idCompleto(v))) return ['Escolha todas as perícias da ocupação.']
      const ids = e.vagas.map((v) => normalizarId(v!).toLowerCase())
      if (new Set(ids).size !== ids.length) return ['Cada vaga precisa de uma perícia diferente.']
      return []
    }
    case 'pontosDaOcupacao': {
      if (!finais) return []
      const o = ocupacaoDoEstado(e)
      const total = pontosDaOcupacao(o, finais).total
      const gastos = somaDosPontos(e.pontosDaOcupacao)
      const falta: string[] = []
      if (gastos > total) falta.push(`Você gastou ${gastos - total} pontos a mais.`)
      return [...falta, ...acimaDoTeto(p), ...travaOuAviso(p, avisosDaOcupacao(p))]
    }
    case 'interesse': {
      if (!finais) return []
      const total = finais.int * 2
      const gastos = somaDosPontos(e.pontosDeInteresse)
      const falta: string[] = []
      if (gastos > total) falta.push(`Você gastou ${gastos - total} pontos a mais.`)
      return [...falta, ...acimaDoTeto(p), ...travaOuAviso(p, avisosDoInteresse(p))]
    }
    case 'antecedentes':
    case 'equipamento':
      return []
    case 'detalhes': {
      const erro = erroDoNome(e.nome)
      return erro ? [erro] : []
    }
    case 'resumo':
      return caracteristicasFinais(e) ? [] : ['Role as características.']
  }
}

function acimaDoTeto({ estado: e, finais, maximoDaPericia }: PropsDoPasso) {
  if (!finais) return []
  return periciasComPontos(e).some(
    (id) => valorFinal(e, id, finais) > tetoDaPericia(id, maximoDaPericia),
  )
    ? [`Nenhuma perícia pode passar de ${maximoDaPericia}.`]
    : []
}
