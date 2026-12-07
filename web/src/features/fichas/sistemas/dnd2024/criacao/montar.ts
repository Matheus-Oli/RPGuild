import type { Custo, Ref, RegistroDoConteudo } from '@/lib/api/conteudo'
import {
  ATRIBUTOS,
  dadosIniciais,
  LADOS,
  TAMANHOS,
  type DadosDnd2024,
  type ItemDoInventario,
  type Magia,
  type Tamanho,
} from '../dados'
import type { Obter } from './catalogo'
import { valoresDa, type EscolhaAtiva, type RegistrosDasEscolhas } from './escolhas'
import { aumentosDoAntecedente, baseDosAtributos, type EstadoDaCriacao } from './estado'

/**
 * A ficha v2 que sai do assistente (nível 1): refs, `choices`, `feats`, atributos base + aumentos
 * do antecedente, inventário e magias. Os números (PV máximo, CA, perícias) saem do motor.
 */

export interface RegistrosDaCriacao extends RegistrosDasEscolhas {
  obter: Obter
}

/** Um item do equipamento inicial do registro (seção 5.7). */
type ItemInicial =
  | { slug: string; qty: number; note?: string }
  | { choiceOf: string[] | { filter: Record<string, unknown> }; qty: number }
  | { choiceRef: string; qty: number }

export interface OpcaoDeEquipamento {
  option: string
  items: ItemInicial[]
  coins?: Custo
}

export const opcoesDeEquipamento = (r: { data: { startingEquipment?: unknown[] } } | null) =>
  (r?.data.startingEquipment ?? []) as OpcaoDeEquipamento[]

/** A chave do item à escolha no estado ("class:3"). */
export const chaveDoItem = (dono: 'class' | 'background', i: number) => `${dono}:${i}`

/** Os itens de uma opção com as escolhas resolvidas (slug e quantidade; sem os que faltam). */
export function itensDaOpcao(
  e: EstadoDaCriacao,
  opcao: OpcaoDeEquipamento | undefined,
  dono: 'class' | 'background',
  prefixo: string,
): { slug: string; qty: number; note?: string }[] {
  return (opcao?.items ?? []).flatMap((item, i) => {
    if ('slug' in item) return [item]
    const slug =
      'choiceRef' in item
        ? e.escolhas[`${prefixo}:${item.choiceRef}`]?.[0]
        : e.itensEscolhidos[chaveDoItem(dono, i)]
    return slug ? [{ slug, qty: item.qty }] : []
  })
}

const TIPOS_EQUIPADOS = ['weapon', 'armor', 'shield']

/**
 * Os itens do inventário: armadura, escudo e armas equipados; o resto na mochila. Pacotes abrem
 * nos itens de dentro; munição conta as unidades do pacote (Flechas: 20). Itens iguais somam.
 */
export function inventarioInicial(
  itens: { slug: string; qty: number; note?: string }[],
  obter: Obter,
): DadosDnd2024['inventory'] {
  const equipment: ItemDoInventario[] = []
  const backpack: ItemDoInventario[] = []
  const pegar = (slug: string, qty: number, note = '') => {
    const r = obter('equipment', slug)
    if (!r) return
    const dentro =
      r.data.kind === 'pack' ? (r.data.contents as { slug: string; qty: number }[]) : null
    if (dentro?.length) {
      for (const x of dentro) pegar(x.slug, x.qty * qty)
      return
    }
    const porPacote = r.data.kind === 'ammunition' && r.data.quantity ? r.data.quantity : 1
    const equipado = TIPOS_EQUIPADOS.includes(r.data.kind)
    const lista = equipado ? equipment : backpack
    const igual = lista.find((i) => i.ref?.slug === r.slug && i.notes === note)
    if (igual) {
      igual.qty += qty * porPacote
      return
    }
    lista.push({
      id: `${equipado ? 'equipamento' : 'mochila'}-${lista.length}`,
      ref: { type: 'equipment', slug: r.slug, origin: r.origin },
      name: r.name,
      qty: qty * porPacote,
      weight: Math.round(((r.data.weightKg ?? 0) / porPacote) * 1000) / 1000,
      notes: note,
      equipped: equipado,
      attuned: false,
    })
  }
  for (const i of itens) pegar(i.slug, i.qty, i.note)
  return { equipment, backpack }
}

const NOME_DA_MOEDA: Record<Custo['coin'], string> = {
  cp: 'PC',
  sp: 'PP',
  ep: 'PE',
  gp: 'PO',
  pp: 'PL',
}

/** "15 PO + 5 PP". */
export const textoDasMoedas = (m: Partial<Record<Custo['coin'], number>>) =>
  (['pp', 'gp', 'ep', 'sp', 'cp'] as const)
    .filter((c) => m[c])
    .map((c) => `${m[c]} ${NOME_DA_MOEDA[c]}`)
    .join(' + ') || 'nenhuma'

/** Soma as moedas das opções. */
export function somarMoedas(custos: (Custo | undefined)[]) {
  const total = { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 }
  for (const c of custos) if (c) total[c.coin] += c.amount
  return total
}

/** O dano (ou a cura) que a magia rola no nível dela, se houver ("1d10", "3d6"). */
function danoDaMagia(m: RegistroDoConteudo<'spell'>) {
  const nivel = String(Math.max(1, m.data.level))
  const d = m.data.damage?.[0] as
    { bySlotLevel?: Record<string, string>; byCharacterLevel?: Record<string, string> } | undefined
  const h = m.data.healing as { bySlotLevel?: Record<string, string> } | undefined
  return d?.byCharacterLevel?.['1'] ?? d?.bySlotLevel?.[nivel] ?? h?.bySlotLevel?.[nivel] ?? ''
}

/** As magias escolhidas (classe e talentos) e o grimório do Mago. */
function magiasDaCriacao(
  e: EstadoDaCriacao,
  ativas: EscolhaAtiva[],
  r: RegistrosDaCriacao,
): DadosDnd2024['spellcasting'] {
  const d = dadosIniciais().spellcasting
  const spells: Magia[] = []
  const spellbook: Ref[] = []
  for (const a of ativas) {
    if (a.escolha.kind !== 'spell') continue
    const doGrimorio = typeof a.escolha.choose === 'object' && 'start' in a.escolha.choose
    for (const slug of valoresDa(e, a)) {
      const m = r.obter('spell', slug)
      if (!m) continue
      const ref: Ref = { type: 'spell', slug: m.slug, origin: m.origin }
      if (doGrimorio) {
        spellbook.push(ref)
        continue
      }
      if (spells.some((s) => s.ref?.slug === m.slug)) continue
      const sempre = !!a.doTalento && m.data.level > 0 && !!a.escolha.grantsAs?.alwaysPrepared
      spells.push({
        id: `magia-${spells.length}`,
        ref,
        name: m.name,
        level: m.data.level,
        prepared: true,
        alwaysPrepared: sempre,
        source: a.doTalento ? a.prefixo : (r.classe?.slug ?? ''),
        concentration: m.data.concentration,
        damage: danoDaMagia(m),
        notes: '',
      })
    }
  }
  return { ...d, spells, spellbook }
}

export function montarFicha(
  e: EstadoDaCriacao,
  ativas: EscolhaAtiva[],
  r: RegistrosDaCriacao,
): DadosDnd2024 {
  const d = dadosIniciais()
  const { classe, antecedente, especie, subespecie } = r

  const base = baseDosAtributos(e)
  const aumentos = aumentosDoAntecedente(e, antecedente?.data.abilityOptions)
  const refDe = (x: RegistroDoConteudo | null): Ref | undefined =>
    x ? { type: x.type, slug: x.slug, origin: x.origin } : undefined

  // Escolhas: tudo menos magia (fica em `spellcasting`); a subespécie grava a escolhida.
  const choices: Record<string, string[]> = {}
  for (const a of ativas) {
    if (a.escolha.kind === 'spell') continue
    const v =
      a.escolha.kind === 'subspecies' ? (e.subespecie ? [e.subespecie] : []) : valoresDa(e, a)
    if (v.length) choices[a.chave] = v
  }

  // Talentos: o de origem do antecedente e os escolhidos (Estilo de Luta, Versátil).
  const feats: DadosDnd2024['feats'] = []
  if (antecedente?.data.feat)
    feats.push({
      id: 'talento-de-origem',
      ref: { type: 'feat', slug: antecedente.data.feat.slug, origin: antecedente.origin },
      source: `background:${antecedente.slug}`,
      atLevel: 1,
    })
  for (const a of ativas)
    if (a.escolha.kind === 'feat')
      for (const slug of valoresDa(e, a))
        feats.push({
          id: `talento-${feats.length}`,
          ref: { type: 'feat', slug, origin: '2024' },
          source: a.prefixo,
          atLevel: 1,
        })

  // Equipamento inicial da classe e do antecedente.
  const daClasse = opcoesDeEquipamento(classe).find((o) => o.option === e.equipamentoDaClasse)
  const doAntecedente = opcoesDeEquipamento(antecedente).find(
    (o) => o.option === e.equipamentoDoAntecedente,
  )
  const itens = [
    ...itensDaOpcao(e, daClasse, 'class', `class:${classe?.slug}`),
    ...itensDaOpcao(e, doAntecedente, 'background', `background:${antecedente?.slug}`),
  ]
  // Mago: o grimório entra sempre (é nele que ficam as magias).
  if (
    classe?.data.spellcasting?.preparation === 'spellbook' &&
    !itens.some((i) => i.slug === 'grimorio')
  )
    itens.push({ slug: 'grimorio', qty: 1 })
  const inventory = inventarioInicial(itens, r.obter)
  const moedas = somarMoedas([daClasse?.coins, doAntecedente?.coins])

  // Idiomas: Comum + os 2 escolhidos (12.1).
  const idiomas = ['comum', ...e.idiomas].flatMap((slug) => {
    const l = r.obter('language', slug)
    return l ? [{ type: 'language' as const, key: l.slug, name: l.name }] : []
  })

  const opcoesDeTamanho = (especie?.data.sizeOptions ?? []).filter((t): t is Tamanho =>
    (TAMANHOS as readonly string[]).includes(t),
  )
  const tamanho = e.tamanho && opcoesDeTamanho.includes(e.tamanho) ? e.tamanho : opcoesDeTamanho[0]

  return {
    ...d,
    identity: {
      ...d.identity,
      speciesRef: refDe(especie),
      subspeciesRef: refDe(subespecie),
      backgroundRef: refDe(antecedente),
      classes: classe
        ? [
            {
              ref: refDe(classe),
              name: classe.name,
              level: 1,
              hitDie: classe.data.hitDie,
              hpByLevel: [LADOS[classe.data.hitDie]],
            },
          ]
        : d.identity.classes,
      xp: 0,
      alignment: e.tendencia || undefined,
    },
    abilities: {
      method: e.metodo,
      base: Object.fromEntries(
        ATRIBUTOS.map((a) => [a, base[a] ?? 10]),
      ) as DadosDnd2024['abilities']['base'],
    },
    abilityIncreases: ATRIBUTOS.flatMap((a) =>
      aumentos[a]
        ? [
            {
              id: `aumento-antecedente-${a}`,
              ability: a,
              amount: aumentos[a],
              source: { kind: 'background' as const, ref: refDe(antecedente) },
            },
          ]
        : [],
    ),
    choices,
    feats,
    extraProficiencies: idiomas,
    inventory,
    coins: { ...d.coins, ...moedas, showEp: moedas.ep > 0, showPp: moedas.pp > 0 },
    spellcasting: magiasDaCriacao(e, ativas, r),
    manual: { ...d.manual, size: tamanho ?? d.manual.size },
    personality: e.personalidade,
  }
}
