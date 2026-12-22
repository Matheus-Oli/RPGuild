import { MANANCIAIS, type Atributo, type DadosFu, type Manancial } from '../dados'
import { nomeDoCodigo, deDano } from '../textos'

/**
 * As invocações do Invoker (Atlas Natural Fantasy, p. 155–157). Em cada cena há dois mananciais, que
 * o jogador marca na ficha (`invoker.springs`). Nomes em inglês incertos (glossário); efeitos nossos.
 * O NP em Invocation decide o acesso (1 = explosão; 2 = + praga; 3 = todas). Nível 20 (+5 de dano,
 * +10 de cura ou MP perdido) e 40 (+10, +20). Custo: 5 MP, e 10 MP a mais por alvo extra.
 */

export const CUSTO_DA_INVOCACAO = 5
export const CUSTO_DO_ALVO_EXTRA = 10

export const NOME_DO_MANANCIAL: Record<Manancial, string> = {
  air: 'Ar',
  earth: 'Terra',
  fire: 'Fogo',
  bolt: 'Raio',
  water: 'Água',
}

/** O tipo de dano de cada manancial (a água é gelo). */
export const DANO_DO_MANANCIAL: Record<Manancial, string> = {
  air: 'air',
  earth: 'earth',
  fire: 'fire',
  bolt: 'bolt',
  water: 'ice',
}

export type TipoDeInvocacao = 'explosao' | 'praga' | 'efeito'

/** Power of the Five Wellsprings (Atlas Natural Fantasy): o atributo de cada manancial; terra, à escolha. */
export const ATRIBUTO_DO_MANANCIAL: Record<Manancial, Atributo | null> = {
  air: 'ins',
  earth: null,
  fire: 'dex',
  bolt: 'mig',
  water: 'wlp',
}

export interface Invocacao {
  id: string
  nome: string
  manancial: Manancial
  tipo: TipoDeInvocacao
  /** O NP mínimo para usar. */
  np: number
  /** O texto, com os bônus de nível já somados. */
  texto: (c: { nivel: number; npExpandir: number }) => string
}

/** +5 de dano no nível 20 e +10 no 40. */
const danoExtra = (nivel: number) => (nivel >= 40 ? 10 : nivel >= 20 ? 5 : 0)
/** +10 de PV recuperado ou PM perdido no nível 20 e +20 no 40. */
const pontosExtra = (nivel: number) => (nivel >= 40 ? 20 : nivel >= 20 ? 10 : 0)

const explosao = (id: string, nome: string, m: Manancial): Invocacao => ({
  id,
  nome,
  manancial: m,
  tipo: 'explosao',
  np: 1,
  texto: ({ nivel, npExpandir }) =>
    `Causa ${20 + danoExtra(nivel) + npExpandir} de dano de ${DANO_DO_MANANCIAL[m]} ao alvo.`,
})

const praga = (id: string, nome: string, m: Manancial, contra: [string, string]): Invocacao => ({
  id,
  nome,
  manancial: m,
  tipo: 'praga',
  np: 2,
  texto: ({ nivel, npExpandir }) =>
    `Até o começo do seu próximo turno, o alvo sofre ${5 + danoExtra(nivel) + npExpandir} de dano adicional de toda fonte de dano ${deDano(contra[0])} e ${deDano(contra[1])}.`,
})

const cura = (id: string, nome: string, m: Manancial): Invocacao => ({
  id,
  nome,
  manancial: m,
  tipo: 'efeito',
  np: 3,
  texto: ({ nivel }) => `O alvo recupera ${30 + pontosExtra(nivel)} PV.`,
})

const golpe = (
  id: string,
  nome: string,
  m: Manancial,
  status: string,
  perdeMp = false,
): Invocacao => ({
  id,
  nome,
  manancial: m,
  tipo: 'efeito',
  np: 3,
  texto: ({ nivel }) =>
    perdeMp
      ? `O alvo perde ${20 + pontosExtra(nivel)} PM e fica ${nomeDoCodigo(status)}.`
      : `Causa ${10 + danoExtra(nivel)} de dano de ${DANO_DO_MANANCIAL[m]} e o alvo fica ${nomeDoCodigo(status)}.`,
})

export const INVOCACOES: Invocacao[] = [
  explosao('aero-blast', 'Aero Explosão', 'air'),
  praga('aero-plague', 'Aero Praga', 'air', ['bolt', 'fire']),
  cura('breeze', 'Brisa', 'air'),
  golpe('tornado', 'Tornado', 'air', 'dazed'),
  explosao('geo-blast', 'Geo Explosão', 'earth'),
  praga('geo-plague', 'Geo Praga', 'earth', ['air', 'ice']),
  cura('sprout', 'Germinar', 'earth'),
  golpe('quicksand', 'Areia Movediça', 'earth', 'slow'),
  explosao('pyro-blast', 'Pyro Explosão', 'fire'),
  praga('pyro-plague', 'Pyro Praga', 'fire', ['earth', 'ice']),
  golpe('spark', 'Centelha', 'fire', 'shaken'),
  golpe('smoke', 'Fumaça', 'fire', 'weak', true),
  explosao('electro-blast', 'Electro Explosão', 'bolt'),
  praga('electro-plague', 'Electro Praga', 'bolt', ['earth', 'fire']),
  golpe('static', 'Estática', 'bolt', 'slow'),
  golpe('thunder', 'Trovão', 'bolt', 'dazed', true),
  explosao('hydro-blast', 'Hidro Explosão', 'water'),
  praga('hydro-plague', 'Hidro Praga', 'water', ['air', 'bolt']),
  golpe('chill', 'Calafrio', 'water', 'dazed', true),
  golpe('freeze', 'Congelar', 'water', 'weak'),
]

export const NOME_DO_TIPO_DE_INVOCACAO: Record<TipoDeInvocacao, string> = {
  explosao: 'Explosão',
  praga: 'Praga',
  efeito: 'Efeito',
}

/** O NP em Invocation. */
export const npDeInvocacao = (slDaSkill: number) => slDaSkill

/** Os mananciais marcados na cena (até 2, só os válidos). */
export const manaciaisDaCena = (d: DadosFu): Manancial[] =>
  d.invoker.springs.filter((m): m is Manancial => (MANANCIAIS as readonly string[]).includes(m))

/** Os mananciais que valem agora: os da cena e o Inner Wellspring (um manancial a mais). */
export const manaciaisAbertos = (d: DadosFu, temInterior: boolean): Manancial[] => {
  const r = new Set(manaciaisDaCena(d))
  if (temInterior && d.invoker.inner && (MANANCIAIS as readonly string[]).includes(d.invoker.inner))
    r.add(d.invoker.inner as Manancial)
  return [...r]
}

/** As invocações liberadas pelo NP e pelos mananciais abertos. */
export const invocacoesLiberadas = (np: number, abertos: Manancial[]) =>
  INVOCACOES.filter((i) => i.np <= np && abertos.includes(i.manancial))

/** O custo em MP: 5, e 10 a mais por alvo extra (até NP em Connected Invocations alvos extras por 10 MP). */
export const custoDaInvocacao = (alvosExtras: number) =>
  CUSTO_DA_INVOCACAO + CUSTO_DO_ALVO_EXTRA * Math.max(0, alvosExtras)
