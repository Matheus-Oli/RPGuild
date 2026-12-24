import { useMemo } from 'react'
import type { Ficha, FichaDaLista } from '@/lib/api/fichas'
import { corDoPV } from '@/features/fichas/sistemas/dnd2024/calculos'
import { lerDados, type DadosDnd2024 } from '@/features/fichas/sistemas/dnd2024/dados'
import { CONDICAO } from '@/features/fichas/sistemas/dnd2024/textos'
import { numerosDaFicha, temRef } from '@/features/fichas/sistemas/dnd2024/motor'
import { useCatalogoDaFicha } from '@/features/fichas/sistemas/dnd2024/useCatalogoDaFicha'
import {
  lerDados as lerDadosCoc,
  type DadosCoc,
  type Estado,
} from '@/features/fichas/sistemas/coc/dados'
import { NOME_DO_ESTADO } from '@/features/fichas/sistemas/coc/textos'
import {
  corDaBarra,
  pvAtual as pvAtualCoc,
  pvMaximo as pvMaximoCoc,
  sanidadeAtual,
  valorDaPericia,
} from '@/features/fichas/sistemas/coc/regras'
import { lerDados as lerDadosFu, STATUS } from '@/features/fichas/sistemas/fu/dados'
import {
  atualDa,
  corDaBarra as corDaBarraFu,
  defense,
  emCrisis,
  magicDefense,
  maximoDa,
} from '@/features/fichas/sistemas/fu/regras'
import { NOME_DO_STATUS } from '@/features/fichas/sistemas/fu/textos'

/** A ficha mais recente da pessoa, sem as de NPC (a lista vem com as atualizadas por último primeiro). */
export const fichaMaisRecente = (fichas: FichaDaLista[] | undefined, userId: string) =>
  fichas?.find((f) => f.owner.userId === userId && !f.isNpc)

/** O que o card do jogador mostra da ficha dele (só o mestre vê). */
export interface ResumoDaFicha {
  /** Como a ficha mostra: "Guerreiro 3 / Mago 2" (vazio sem nome de classe). */
  classe: string
  nivel: number
  pvAtual: number
  pvMaximo: number
  /** Quanto da barra de PV fica cheia (0 a 100). */
  pvPct: number
  pvCor: string
  /** A linha embaixo do nome, quando o sistema não tem classe e nível (Call of Cthulhu). */
  linha?: string
  /** As defesas, na ordem em que o mestre procura (CA; Defesa e Defesa Mágica; Esquivar). */
  defesas: { rotulo: string; valor: number; nome: string }[]
  /** Condições, status e estados que valem agora. */
  marcas: string[]
  /** O que mais o mestre consulta sem abrir a ficha: percepção passiva, Sanidade, PM. */
  notas: string[]
}

const lerSemErro = (ficha: Ficha | undefined): DadosDnd2024 | undefined => {
  if (!ficha) return undefined
  try {
    return lerDados(ficha.data)
  } catch {
    return undefined
  }
}

/**
 * Classe, nível e PV de uma ficha de D&D 2024, pelo mesmo motor da ficha. Null (o "—" da tela) sem
 * ficha, em outro sistema, enquanto o catálogo da ficha carrega ou se a conta falhar.
 */
export function useResumoDaFicha(ficha: Ficha | undefined, sistema: string): ResumoDaFicha | null {
  const coc = useMemo(
    () => (sistema === 'coc' && ficha ? resumoCoc(ficha) : null),
    [ficha, sistema],
  )
  const fu = useMemo(() => (sistema === 'fu' && ficha ? resumoFu(ficha) : null), [ficha, sistema])
  const dnd = useResumoDnd(ficha, sistema)
  return sistema === 'coc' ? coc : sistema === 'fu' ? fu : dnd
}

/** O estado mais grave da ficha (morto, morrendo, insanidades...), para o mestre ver de longe. */
const ESTADOS_POR_GRAVIDADE: Estado[] = [
  'dead',
  'dying',
  'permanentInsanity',
  'unconscious',
  'indefiniteInsanity',
  'temporaryInsanity',
  'majorWound',
]
const estadosDe = (d: DadosCoc) =>
  ESTADOS_POR_GRAVIDADE.filter((e) => d.status[e]).map((e) => NOME_DO_ESTADO[e].nome)
const estadoMaisGrave = (d: DadosCoc) => {
  return estadosDe(d)[0] ?? ''
}

/** Ocupação, Sanidade, o estado mais grave e PV de uma ficha de Call of Cthulhu. */
function resumoCoc(ficha: Ficha): ResumoDaFicha | null {
  try {
    const d = lerDadosCoc(ficha.data)
    const pvMaximo = pvMaximoCoc(d)
    const pvAtual = pvAtualCoc(d)
    return {
      classe: d.identity.occupation.trim(),
      nivel: 0,
      pvAtual,
      pvMaximo,
      pvPct: pvMaximo > 0 ? Math.min(100, Math.max(0, (pvAtual / pvMaximo) * 100)) : 0,
      pvCor: corDaBarra(pvAtual, pvMaximo),
      linha: [
        d.identity.occupation.trim() || 'Investigador',
        `SAN ${sanidadeAtual(d)}`,
        estadoMaisGrave(d),
      ]
        .filter(Boolean)
        .join(' · '),
      defesas: [{ rotulo: 'ESQ', valor: valorDaPericia(d, 'dodge'), nome: 'Esquivar' }],
      marcas: estadosDe(d),
      notas: [`Sanidade ${sanidadeAtual(d)}`, `Sorte ${d.luck.current}`],
    }
  } catch {
    return null
  }
}

/** Identity, nível e HP de uma ficha de Fabula Ultima (com "Crisis" quando estiver). */
function resumoFu(ficha: Ficha): ResumoDaFicha | null {
  try {
    const d = lerDadosFu(ficha.data)
    const pvMaximo = maximoDa(d, 'hp')
    const pvAtual = atualDa(d, 'hp')
    return {
      classe: d.traits.identity.trim(),
      nivel: d.level,
      pvAtual,
      pvMaximo,
      pvPct: pvMaximo > 0 ? Math.min(100, Math.max(0, (pvAtual / pvMaximo) * 100)) : 0,
      pvCor: corDaBarraFu(pvAtual, pvMaximo),
      linha: [d.traits.identity.trim(), `Nível ${d.level}`, emCrisis(d) ? 'Crise' : '']
        .filter(Boolean)
        .join(' · '),
      defesas: [
        { rotulo: 'DEF', valor: defense(d), nome: 'Defesa' },
        { rotulo: 'DEF M', valor: magicDefense(d), nome: 'Defesa Mágica' },
      ],
      marcas: [
        ...(emCrisis(d) ? ['Crise'] : []),
        ...STATUS.filter((x) => d.statuses[x]).map((x) => NOME_DO_STATUS[x].nome),
      ],
      notas: [`PM ${atualDa(d, 'mp')} / ${maximoDa(d, 'mp')}`],
    }
  } catch {
    return null
  }
}

function useResumoDnd(ficha: Ficha | undefined, sistema: string): ResumoDaFicha | null {
  const dados = useMemo(
    () => (sistema === 'dnd2024' ? lerSemErro(ficha) : undefined),
    [ficha, sistema],
  )
  const catalogo = useCatalogoDaFicha(dados)
  return useMemo(() => {
    // Com `ref`, os números provisórios (sem o catálogo) não são os da ficha: espera o catálogo.
    if (!dados || (temRef(dados) && !catalogo)) return null
    try {
      const numeros = numerosDaFicha(dados, catalogo)
      const pvMaximo = numeros.pvMaximo.valor
      const pvAtual = dados.hp.current
      return {
        classe: dados.identity.classes
          .filter((c) => c.name.trim())
          .map((c) => `${c.name.trim()} ${c.level}`)
          .join(' / '),
        nivel: numeros.nivel,
        pvAtual,
        pvMaximo,
        pvPct: pvMaximo > 0 ? Math.min(100, Math.max(0, (pvAtual / pvMaximo) * 100)) : 0,
        pvCor: corDoPV(pvAtual, pvMaximo),
        defesas: [{ rotulo: 'CA', valor: numeros.ca.valor, nome: 'Classe de Armadura' }],
        marcas: [
          ...(dados.hp.temp > 0 ? [`+${dados.hp.temp} PV temporários`] : []),
          ...(dados.concentration ? ['Concentrando'] : []),
          ...dados.conditions.map((c) => CONDICAO[c].nome),
        ],
        notas: [`Percepção passiva ${numeros.passivas.perception.valor}`],
      }
    } catch {
      return null
    }
  }, [dados, catalogo])
}
