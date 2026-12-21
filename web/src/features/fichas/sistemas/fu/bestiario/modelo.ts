import type { Atributo, DadosFu, Status } from '../dados'
import { dadosIniciais } from '../dados'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { TIPOS_DE_DANO } from '../equipamento'
import {
  calcularNpc,
  faixasDeNivel,
  normalizarNpc,
  SEM_AJUSTES,
  type EspecieDeNpc,
  type PostoDeNpc,
} from '../npc/modelo'
import type { NivelDeVilao } from '../npc/ficha'

/**
 * O bestiário pronto (passo 19): modelos de NPC do livro básico (capítulo 5, p. 323–356), dos Exemplos
 * de Chefes (p. 312–317) e dos vilões dos três Atlas. Só nomes e números; as descrições e os efeitos
 * são texto nosso. Os números guardados são os da ficha do livro (PV, PM, Iniciativa e defesas já com
 * poderes e equipamento); `criarFichaDoModelo` calcula os ajustes que faltam sobre a conta do NPC.
 * A cópia vira uma ficha de NPC comum, sem ligação com o modelo.
 */

/** As letras do livro para os nove tipos de dano, na ordem da ficha. */
const LETRA: Record<string, TipoDeDano> = {
  p: 'physical',
  a: 'air',
  b: 'bolt',
  d: 'dark',
  e: 'earth',
  f: 'fire',
  i: 'ice',
  l: 'light',
  t: 'poison',
}
const CODIGO: Record<string, 'vulnerable' | 'resistant' | 'immune' | 'absorb'> = {
  VU: 'vulnerable',
  RE: 'resistant',
  IM: 'immune',
  AB: 'absorb',
}
const STATUS_CURTO: Record<string, Status> = {
  sl: 'slow',
  dz: 'dazed',
  wk: 'weak',
  sh: 'shaken',
  en: 'enraged',
  po: 'poisoned',
}
const ATR: Record<string, Atributo> = { dex: 'dex', ins: 'ins', mig: 'mig', wlp: 'wlp' }

export interface AtaqueDoModelo {
  distancia: boolean
  nome: string
  attrs: string
  /** O bônus de Precisão que o livro mostra (já com o do nível). */
  acc: number
  /** O "n" de (RA + n) como no livro; null = não causa dano. */
  ra: number | null
  tipo: string
  nota: string
}
export interface FeiticoDoModelo {
  nome: string
  attrs: string
  acc: number
  pm: number
  alvo: string
  duracao: string
  ra: number | null
  tipo: string
  efeito: string
  porAlvo: boolean
}

/** Ataque corpo a corpo. */
export const M = (
  nome: string,
  attrs: string,
  acc: number,
  ra: number | null,
  tipo: string,
  nota = '',
): AtaqueDoModelo => ({ distancia: false, nome, attrs, acc, ra, tipo, nota })
/** Ataque à distância. */
export const R = (
  nome: string,
  attrs: string,
  acc: number,
  ra: number | null,
  tipo: string,
  nota = '',
): AtaqueDoModelo => ({ distancia: true, nome, attrs, acc, ra, tipo, nota })
/** Feitiço (`attrs` vazio = sem Magic Check). */
export const F = (
  nome: string,
  attrs: string,
  acc: number,
  pm: number,
  alvo: string,
  duracao: string,
  ra: number | null,
  tipo: string,
  efeito = '',
  porAlvo = false,
): FeiticoDoModelo => ({ nome, attrs, acc, pm, alvo, duracao, ra, tipo, efeito, porAlvo })

export interface ModeloDeNpc {
  id: string
  nome: string
  nivel: number
  especie: EspecieDeNpc
  posto: PostoDeNpc
  substitui: number
  desc: string
  tracos: string[]
  /** Dados base finais, na ordem do livro: DES, AST, VIG, VON. */
  atr: [number, number, number, number]
  /** PV do livro (-1 = a criatura não tem PV; usa a conta do modelo). */
  pv: number
  pm: number
  inic: number
  /** Defesa: bônus ("+1") ou valor fixo ("11"). */
  def: string
  dm: string
  /** Afinidades por letra do livro: "VU:p,a RE:e IM:t". */
  af: string
  /** Imunidades além das da espécie: sl dz wk sh en po. */
  imu: string
  equip: string
  atq: AtaqueDoModelo[]
  fei: FeiticoDoModelo[]
  reg: [string, string][]
  /** Só na ficha principal de um grupo de vilão. */
  vilao?: NivelDeVilao
}

export type EntradaDoModelo = Partial<ModeloDeNpc> &
  Pick<ModeloDeNpc, 'id' | 'nome' | 'nivel' | 'especie' | 'tracos' | 'atr' | 'pv' | 'pm' | 'inic'>

/** Monta um modelo; `tracos` vem como "a, b, c, d". */
export function npc(
  e: Omit<EntradaDoModelo, 'tracos' | 'def' | 'dm'> & { tracos: string; def?: string; dm?: string },
): ModeloDeNpc {
  return {
    posto: 'soldier',
    substitui: 1,
    desc: '',
    def: '+0',
    dm: '+0',
    af: '',
    imu: '',
    equip: '',
    atq: [],
    fei: [],
    reg: [],
    ...e,
    tracos: e.tracos.split(',').map((t) => t.trim()),
  }
}

const dadoDoLivro = (n: number) => ([6, 8, 10, 12].includes(n) ? n : 8) as 6 | 8 | 10 | 12

/** A ficha (`data`) do modelo, pronta para `criarFicha`. A cópia não recalcula nada do nível. */
export function criarDadosDoModelo(m: ModeloDeNpc): DadosFu {
  const base = dadosIniciais()
  const [dex, ins, mig, wlp] = m.atr.map(dadoDoLivro)
  const faixas = faixasDeNivel(m.nivel)
  const bonusNivel = Math.floor(m.nivel / 10)
  const afinidades: Record<string, string | null> = Object.fromEntries(
    TIPOS_DE_DANO.map((t) => [t, null]),
  )
  for (const grupo of m.af.split(' ').filter(Boolean)) {
    const [cod, letras] = grupo.split(':')
    for (const l of letras.split(',')) afinidades[LETRA[l]] = CODIGO[cod]
  }
  const imunidades = Object.fromEntries(
    Object.values(STATUS_CURTO).map((s) => [s, false]),
  ) as Record<Status, boolean>
  for (const c of m.imu.split(' ').filter(Boolean)) imunidades[STATUS_CURTO[c]] = true

  const attrs = (s: string) =>
    (s ? s.split(' ').map((a) => ATR[a]) : ['ins', 'wlp']) as [Atributo, Atributo]
  const dano = (ra: number | null) => (ra === null ? 0 : Math.max(0, ra - faixas * 5))
  const dados: DadosFu = {
    ...base,
    kind: 'npc',
    level: m.nivel,
    attributes: { dex, ins, mig, wlp } as DadosFu['attributes'],
    affinities: { ...base.affinities, ...afinidades } as DadosFu['affinities'],
    statusImmunities: { ...base.statusImmunities, ...imunidades },
    npc: {
      ...base.npc,
      species: m.especie,
      rank: m.posto,
      replaces: m.substitui,
      raises: [],
      traits: [...m.tracos, '', '', '', ''].slice(0, 4),
      attacks: m.atq.map((a, i) => ({
        id: `${m.id}-a${i + 1}`,
        name: a.nome,
        attributes: attrs(a.attrs),
        accuracy: a.acc - bonusNivel,
        damage: dano(a.ra),
        type: a.tipo,
        ranged: a.distancia,
        notes: [a.ra === null ? 'Não causa dano.' : '', a.nota].filter(Boolean).join(' '),
      })),
      spells: m.fei.map((s, i) => ({
        id: `${m.id}-f${i + 1}`,
        name: s.nome,
        cost: s.pm,
        target: `${s.alvo} · ${s.duracao}${s.porAlvo ? ' · custo × alvos' : ''}`,
        damage: s.ra === null ? null : dano(s.ra),
        type: s.tipo,
        attributes: attrs(s.attrs),
        effect: s.efeito,
        accuracy: s.attrs ? s.acc - bonusNivel : 0,
      })),
      specials: [...(m.equip ? [['Equipamento', m.equip]] : []), ...m.reg]
        .slice(0, 20)
        .map(([name, text], i) => ({ id: `${m.id}-r${i + 1}`, name, text })),
      villain: { ...base.npc.villain, tier: m.vilao ?? 'none', ultima: null, spent: 0 },
    },
  }
  // Os ajustes: o que falta entre a conta do livro (PV, PM, Iniciativa, Defesa) e a do modelo.
  const c = calcularNpc(normalizarNpc(modeloSemAjuste(dados)))
  const fixo = (s: string, dado: number) => (/^[+-]/.test(s) ? Number(s) : Number(s) - dado)
  dados.npc.adjust = {
    ...SEM_AJUSTES,
    // No soldado a sobra vai como PV e PM de poderes: se o mestre o promover, a patente multiplica (p. 295).
    [m.posto === 'soldier' ? 'powerHp' : 'hp']: m.pv < 0 ? 0 : m.pv - c.hpMax,
    [m.posto === 'soldier' ? 'powerMp' : 'mp']: m.pm - c.mpMax,
    initiative: m.inic - (c.iniciativa ?? 0),
    defense: fixo(m.def, c.atributos.dex),
    magicDefense: fixo(m.dm, c.atributos.ins),
  }
  return dados
}

/** O modelo de NPC da ficha sem ajustes (só para a conta). */
function modeloSemAjuste(d: DadosFu) {
  return {
    level: d.level,
    species: d.npc.species,
    rank: d.npc.rank,
    replaces: d.npc.replaces,
    attributes: d.attributes,
    raises: [],
    attacks: [],
    spells: [],
    specials: [],
  }
}

// ---------------------------------------------------------------- grupos (chefes e vilões)

export interface RelogioDoGrupo {
  nome: string
  tipo: 'progress' | 'threat'
  secoes: number
  /** Seções já preenchidas ao criar. */
  iniciais?: number
  /** Aviso quando o livro pede mais seções que o máximo do Clock (12). */
  nota?: string
  visivel: boolean
}
export interface MembroDoGrupo {
  modelo: ModeloDeNpc
  quantidade?: number
  /** "Fase 2", "Capanga"…: aparece no catálogo. */
  papel?: string
}
export interface GrupoDeNpc {
  id: string
  nome: string
  /** 'boss' = Exemplo de Chefe do livro básico. */
  tipo: 'boss' | 'villain'
  atlas?: 'high' | 'natural' | 'techno'
  vilao: NivelDeVilao
  nivel: number
  desc: string
  membros: MembroDoGrupo[]
  relogios?: RelogioDoGrupo[]
}
