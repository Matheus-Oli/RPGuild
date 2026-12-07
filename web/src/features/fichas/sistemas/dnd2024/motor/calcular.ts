import type { Efeito, RegistroDoConteudo, Usos, ValorVariavel } from '@/lib/api/conteudo'
import {
  ATRIBUTOS,
  NIVEIS_DE_MAGIA,
  PERICIAS,
  TAMANHOS,
  type Atributo,
  type Condicao,
  type DadosDnd2024,
  type ItemDoInventario,
  type Pericia,
  type Tamanho,
} from '../dados'
import {
  ATRIBUTO_DA_PERICIA,
  NOME_DA_PERICIA,
  NOME_DO_ATRIBUTO,
  NOME_DO_TAMANHO,
  NOME_DO_TIPO_DE_DANO,
  CONDICAO,
} from '../textos'
import {
  buscar,
  CATEGORIAS_DE_ARMA,
  daRef,
  deProficiencias,
  equipamentoDoItem,
  escolhido,
  fontesDaFicha,
  itensDaFicha,
  nivelTotal,
  REF_DOS_ESPACOS_DA_MULTICLASSE,
  type Catalogo,
  type Fonte,
} from './catalogo'
import { efeitosDosAjustes } from './ataques'
import { peloNivel } from './leitura'
import {
  comSinal,
  decimal,
  type AtivacaoDaFicha,
  type CdEAtaque,
  type ConjuracaoDaClasse,
  type EfeitoDaRolagem,
  type RecursoDaFicha,
  type DefesaDoCatalogo,
  type ItemDeProficiencia,
  type NivelDeTreino,
  type Numero,
  type Numeros,
  type Parte,
  type SentidoDoCatalogo,
} from './numeros'

/**
 * O motor da ficha de D&D 2024 (regras 2024, seção 12 da especificação): recebe o `data` v2 e o
 * catálogo já carregado e devolve os números, cada um com as partes que o formam. Puro, sem
 * React. Efeitos com `when` não entram na conta: viram lembrete na dica do número.
 */

/** Bônus de proficiência pelo nível total (12.2). */
export const proficienciaDoNivel = (nivel: number) => 2 + Math.floor((Math.max(1, nivel) - 1) / 4)

const modificador = (valor: number) => Math.floor((valor - 10) / 2)

/** Condições que incluem Incapacitado (12.6). */
const INCAPACITAM: Condicao[] = [
  'incapacitated',
  'paralyzed',
  'petrified',
  'stunned',
  'unconscious',
]

const NOME_DA_ARMADURA = {
  light: 'Armaduras leves',
  medium: 'Armaduras médias',
  heavy: 'Armaduras pesadas',
  shield: 'Escudos',
} as const

const NOME_DA_CATEGORIA_DE_ARMA: Record<string, string> = {
  simple: 'Armas simples',
  martial: 'Armas marciais',
  martialLight: 'Armas marciais com a propriedade Leve',
  martialFinesseOrLight: 'Armas marciais com Acuidade ou Leve',
}

const NOME_DO_MODO: Partial<Record<Efeito['mode'], string>> = {
  advantage: 'Vantagem',
  disadvantage: 'Desvantagem',
  autoFail: 'Falha automática',
  autoCrit: 'Crítico automático',
  resistance: 'Resistência',
  immunity: 'Imunidade',
  vulnerability: 'Vulnerabilidade',
  set: 'Vira',
  setMin: 'No mínimo',
  reduce: 'Reduz',
  blocked: 'Bloqueado',
}

const MULTIPLICADOR_DE_CARGA: Record<Tamanho, number> = {
  tiny: 0.5,
  small: 1,
  medium: 1,
  large: 2,
  huge: 4,
  gargantuan: 8,
}

interface Equipado {
  item: ItemDoInventario
  equipamento: RegistroDoConteudo<'equipment'>
}

/** Um efeito com a fonte de onde veio. */
interface EfeitoDaFonte {
  efeito: Efeito
  fonte: Fonte
}

/** O que um d20 junta: dados extras, vantagens, desvantagens e falhas automáticas, com a origem. */
interface D20Coletor {
  dados: string[]
  vantagens: string[]
  desvantagens: string[]
  falha: string[]
}

export function calcular(d: DadosDnd2024, cat: Catalogo): Numeros {
  const nivel = nivelTotal(d)
  const prof = proficienciaDoNivel(nivel)
  const fontes = fontesDaFicha(d, cat)
  const condicoes = new Set(d.conditions)
  const incapacitado = INCAPACITAM.some((c) => condicoes.has(c))
  const ajustes = (alvo: string, chave?: string): Parte[] =>
    d.adjustments
      .filter((a) => a.target === alvo && (!a.key || a.key === chave))
      .map((a) => ({ rotulo: `Ajuste: ${a.source.trim() || 'manual'}`, valor: a.value }))

  // Exaustão (12.6): −2 × nível em todo d20 e −1,5 m × nível no deslocamento.
  const exaustao = d.exhaustion
  const penalExaustao = 2 * exaustao
  const parteDeExaustao = (): Parte[] =>
    exaustao > 0 ? [{ rotulo: `Exaustão ${exaustao}`, valor: -penalExaustao }] : []

  // Armadura e escudo equipados (o primeiro de cada).
  const equipados: Equipado[] = itensDaFicha(d)
    .filter((i) => i.equipped)
    .flatMap((item) => {
      const equipamento = equipamentoDoItem(cat, item)
      return equipamento ? [{ item, equipamento }] : []
    })
  const armadura = equipados.find((e) => e.equipamento.data.kind === 'armor') ?? null
  const escudo = equipados.find((e) => e.equipamento.data.kind === 'shield') ?? null
  const categoriaDaArmadura = armadura?.equipamento.data.armorCategory

  // Um item só concede algo equipado e, se exige sintonização, sintonizado (12.9).
  const fonteVale = (f: Fonte) =>
    !f.item || ((f.item.equipped || !!f.item.attuned) && (!f.exigeSintonia || f.item.attuned))

  const requisitosOk = (e: Efeito, f: Fonte) => {
    const r = e.requires
    if (!r) return true
    if (r.attuned && !f.item?.attuned) return false
    // Empunhado conta como equipado (a ficha só tem `equipped`).
    if ((r.equipped || r.wielded) && f.item && !f.item.equipped) return false
    if (r.active && !d.activations.some((a) => a.id === r.active && a.active)) return false
    if (r.noArmor && armadura) return false
    if (r.noShield && escudo) return false
    if (r.noHeavyArmor && categoriaDaArmadura === 'heavy') return false
    if (r.wearingArmor && !armadura) return false
    if (r.notIncapacitated && incapacitado) return false
    return true
  }

  const validas = fontes.filter(fonteVale)
  const efeitos: EfeitoDaFonte[] = validas.flatMap((fonte) =>
    (fonte.effects ?? [])
      .filter((efeito) => requisitosOk(efeito, fonte))
      .map((efeito) => ({ efeito, fonte })),
  )
  const doAlvo = (...alvos: Efeito['target'][]) =>
    efeitos.filter((x) => alvos.includes(x.efeito.target) && x.efeito.side !== 'against')

  /** Contador da tabela da classe no nível atual (ex.: "unarmoredMovement"). */
  const contador = (nome: string) => {
    for (const c of d.identity.classes) {
      const classe = daRef(cat, c.ref, 'class')
      const linha = classe?.data.progression.find((p) => p.level === c.level)
      const v = linha?.counters?.[nome]
      if (v !== undefined) return typeof v === 'number' ? v : Number.parseFloat(v) || 0
    }
    return 0
  }

  /** O modificador dos atributos, depois que eles saem (valor "mod. de SAB, mínimo 1"). */
  let modPronto: ((a: Atributo) => number) | null = null

  /** O valor numérico de um efeito (null: dado, como "1d4", que o motor não soma). */
  const valorDe = (v: ValorVariavel | undefined): number | null => {
    if (v === undefined) return null
    if (typeof v === 'number') return v
    if (typeof v === 'object')
      return 'counter' in v
        ? contador(v.counter)
        : modPronto
          ? Math.max(v.min, modPronto(v.ability))
          : null
    if (v === 'profBonus') return prof
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }

  /** O texto de um lembrete: "Vantagem: contra Enfeitiçado (Ancestralidade Feérica)". */
  const lembrete = ({ efeito: e, fonte }: EfeitoDaFonte) => {
    const v = valorDe(e.value)
    const modo =
      e.mode === 'bonus' || e.mode === 'penalty'
        ? v !== null
          ? comSinal(e.mode === 'penalty' ? -v : v)
          : `${e.mode === 'penalty' ? '−' : '+'}${String(e.value ?? '')}`
        : (NOME_DO_MODO[e.mode] ?? e.mode)
    return `${modo}${e.when ? `: ${e.when}` : ''} (${fonte.nome})`
  }

  /**
   * Efeitos que somam: bônus/penalidade numéricos sem `when`. Num d20 (`c`), vantagem, desvantagem
   * e falha automática sem `when` e os bônus em dados (Bênção: +1d4) também entram; os outros
   * viram lembrete.
   */
  function somar(lista: EfeitoDaFonte[], partes: Parte[], lembretes: string[], c?: D20Coletor) {
    for (const x of lista) {
      const e = x.efeito
      if (
        c &&
        !e.when &&
        (e.mode === 'advantage' || e.mode === 'disadvantage' || e.mode === 'autoFail')
      ) {
        ;(e.mode === 'advantage'
          ? c.vantagens
          : e.mode === 'disadvantage'
            ? c.desvantagens
            : c.falha
        ).push(x.fonte.nome)
        continue
      }
      if (
        c &&
        !e.when &&
        (e.mode === 'bonus' || e.mode === 'penalty') &&
        typeof e.value === 'string' &&
        /^\d*d\d+$/i.test(e.value)
      ) {
        c.dados.push(`${e.mode === 'penalty' ? '-' : '+'}${e.value}`)
        partes.push({
          rotulo: `${e.mode === 'penalty' ? '−' : ''}${e.value} (${x.fonte.nome})`,
          valor: 0,
          formato: 'oculto',
        })
        continue
      }
      // Só "por nível" (Robustez Anã: +1 PV por nível) não tem `value`.
      const v =
        x.efeito.value === undefined && x.efeito.perLevel !== undefined
          ? 0
          : valorDe(x.efeito.value)
      const numerico = (x.efeito.mode === 'bonus' || x.efeito.mode === 'penalty') && v !== null
      if (x.efeito.when || !numerico) {
        lembretes.push(lembrete(x))
        continue
      }
      const total = (x.efeito.mode === 'penalty' ? -v : v) + (x.efeito.perLevel ?? 0) * nivel
      partes.push({ rotulo: x.fonte.nome, valor: total })
    }
  }

  const numero = (partes: Parte[], lembretes: string[] = [], c?: D20Coletor): Numero => {
    const unico = (l: string[]) => [...new Set(l)]
    const modos = c
      ? {
          vantagens: unico(c.vantagens),
          desvantagens: unico(c.desvantagens),
          falha: unico(c.falha),
        }
      : undefined
    // Os modos também aparecem como lembrete na dica do número.
    const linhas = modos
      ? [
          modos.vantagens.length ? `Vantagem: ${modos.vantagens.join(', ')}` : '',
          modos.desvantagens.length ? `Desvantagem: ${modos.desvantagens.join(', ')}` : '',
          modos.falha.length ? `Falha automática: ${modos.falha.join(', ')}` : '',
        ].filter(Boolean)
      : []
    return {
      valor: partes.reduce((t, p) => t + p.valor, 0),
      partes,
      lembretes: [...linhas.map((l) => `• ${l}`), ...lembretes],
      ...(c ? { dados: c.dados.join(''), d20: modos } : {}),
    }
  }

  /** Um coletor de d20 já com a desvantagem da armadura sem treino (FOR e DES). */
  const coletor = (a?: Atributo): D20Coletor => {
    const c: D20Coletor = { dados: [], vantagens: [], desvantagens: [], falha: [] }
    const sem = semTreinoEmArmadura()
    if (sem && (a === 'str' || a === 'dex')) c.desvantagens.push(sem)
    return c
  }

  // ---- Atributos (base + aumentos, teto 20; 30 com Dádiva Épica) ----
  const temDadiva = d.feats.some((f) => daRef(cat, f.ref, 'feat')?.data.category === 'epicBoon')
  const teto = temDadiva ? 30 : 20
  const nomeDaOrigemDoAumento = (a: DadosDnd2024['abilityIncreases'][number]) => {
    const r = a.source.ref
      ? buscar(cat, a.source.ref.type as 'feat', a.source.ref.slug, a.source.ref.origin)
      : null
    if (r) return r.name
    return (
      a.source.note?.trim() ||
      {
        background: 'Antecedente',
        species: 'Espécie',
        feat: 'Talento',
        item: 'Item',
        adjustment: 'Ajuste',
      }[a.source.kind]
    )
  }
  const atributos = Object.fromEntries(
    ATRIBUTOS.map((a) => {
      const base = d.abilities.base[a]
      const partes: Parte[] = [{ rotulo: 'Base', valor: base, formato: 'simples' }]
      const lembretes: string[] = []
      for (const x of d.abilityIncreases.filter((x) => x.ability === a))
        partes.push({ rotulo: nomeDaOrigemDoAumento(x), valor: x.amount })
      // O ajuste manual entra como aumento (origem "ajuste"): vale o mesmo teto.
      for (const aj of d.adjustments.filter((x) => x.target === 'abilityScore' && x.key === a))
        partes.push({ rotulo: `Ajuste: ${aj.source.trim() || 'manual'}`, valor: aj.value })
      let valor = partes.reduce((t, p) => t + p.valor, 0)
      const limite = Math.max(teto, base)
      if (valor > limite) {
        partes.push({ rotulo: `máximo de ${teto}`, valor: limite - valor })
        valor = limite
      }
      // Itens: bônus com teto próprio (Cinto dos Anões) e "vira no mínimo" (Amuleto da Saúde).
      for (const x of doAlvo('abilityScore').filter(
        (x) => !x.efeito.abilities || x.efeito.abilities.includes(a),
      )) {
        const v = valorDe(x.efeito.value)
        if (x.efeito.when || v === null) {
          lembretes.push(lembrete(x))
        } else if (x.efeito.mode === 'bonus') {
          const novo = Math.max(valor, Math.min(x.efeito.max ?? 30, valor + v))
          if (novo !== valor) partes.push({ rotulo: x.fonte.nome, valor: novo - valor })
          valor = novo
        } else if (x.efeito.mode === 'setMin' && valor < v) {
          partes.push({ rotulo: `${x.fonte.nome} (vira ${v})`, valor: v - valor })
          valor = v
        }
      }
      const n = numero(partes, lembretes)
      return [a, { valor: n, mod: modificador(n.valor) }]
    }),
  ) as Numeros['atributos']
  const mod = (a: Atributo) => atributos[a].mod
  modPronto = mod
  const parteDoMod = (a: Atributo): Parte => ({
    rotulo: `mod. ${NOME_DO_ATRIBUTO[a].sigla}`,
    valor: mod(a),
    formato: 'sinal',
  })

  // ---- Proficiências ----
  const salvaguardasDe = new Map<Atributo, string[]>()
  const periciasDe = new Map<string, { treino: NivelDeTreino; origens: string[] }>()
  const listas = {
    armor: new Map<string, ItemDeProficiencia>(),
    weapon: new Map<string, ItemDeProficiencia>(),
    tool: new Map<string, ItemDeProficiencia>(),
    language: new Map<string, ItemDeProficiencia>(),
  }
  const treinoEmArmadura = new Set<string>()
  const juntar = (mapa: Map<Atributo, string[]>, a: Atributo, origem: string) =>
    mapa.set(a, [...(mapa.get(a) ?? []), origem])
  const pericia = (p: string, treino: NivelDeTreino, origem: string) => {
    const atual = periciasDe.get(p) ?? { treino: 'none' as NivelDeTreino, origens: [] }
    periciasDe.set(p, {
      treino: treino === 'expert' || atual.treino === 'expert' ? 'expert' : 'proficient',
      origens: [...atual.origens, origem],
    })
  }
  const nomeDoRegistro = (tipo: 'equipment' | 'language', slug: string, origem: Fonte['origem']) =>
    buscar(cat, tipo, slug, origem)?.name ?? slug
  const listar = (lista: keyof typeof listas, chave: string, nome: string, origem: string) => {
    if (!listas[lista].has(chave)) listas[lista].set(chave, { nome, origem })
  }

  const inicial = daRef(cat, d.identity.classes[0]?.ref, 'class')
  // Salvaguardas só da classe inicial (multiclasse não soma).
  inicial?.data.savingThrows.forEach((a) => juntar(salvaguardasDe, a, inicial.name))

  for (const f of validas) {
    const g = f.grants
    if (g) {
      if (f.tipo !== 'class') g.savingThrows?.forEach((a) => juntar(salvaguardasDe, a, f.nome))
      g.skills?.forEach((p) => pericia(p, 'proficient', f.nome))
      g.expertise?.forEach((p) => pericia(p, 'expert', f.nome))
      g.armor?.forEach((a) => {
        treinoEmArmadura.add(a)
        listar('armor', a, NOME_DA_ARMADURA[a], f.nome)
      })
      g.weapons?.forEach((w) =>
        listar(
          'weapon',
          w,
          CATEGORIAS_DE_ARMA.includes(w)
            ? NOME_DA_CATEGORIA_DE_ARMA[w]
            : nomeDoRegistro('equipment', w, f.origem),
          f.nome,
        ),
      )
      g.tools?.forEach((t) => listar('tool', t, nomeDoRegistro('equipment', t, f.origem), f.nome))
      g.languages?.forEach((l) =>
        listar('language', l, nomeDoRegistro('language', l, f.origem), f.nome),
      )
    }
    for (const e of f.choices ?? []) {
      const valores = escolhido(d, f, e)
      if (e.kind === 'skill') valores.forEach((p) => pericia(p, 'proficient', f.nome))
      if (e.kind === 'expertise') valores.forEach((p) => pericia(p, 'expert', f.nome))
      if (e.kind === 'tool')
        valores.forEach((t) => listar('tool', t, nomeDoRegistro('equipment', t, f.origem), f.nome))
      if (e.kind === 'language')
        valores.forEach((l) =>
          listar('language', l, nomeDoRegistro('language', l, f.origem), f.nome),
        )
      if (deProficiencias(e))
        valores.forEach((v) =>
          (PERICIAS as readonly string[]).includes(v)
            ? pericia(v, 'proficient', f.nome)
            : listar('tool', v, nomeDoRegistro('equipment', v, f.origem), f.nome),
        )
    }
  }
  for (const p of d.extraProficiencies) {
    if (p.type === 'save' && ATRIBUTOS.includes(p.key as Atributo))
      juntar(salvaguardasDe, p.key as Atributo, 'marcada na ficha')
    if (p.type === 'skill' && p.key) pericia(p.key, 'proficient', 'marcada na ficha')
    if (p.type === 'expertise' && p.key) pericia(p.key, 'expert', 'marcada na ficha')
    if (p.type === 'armor' && p.key) treinoEmArmadura.add(p.key)
  }

  /** A armadura equipada sem treino ("armadura sem treino (Cota de Malha)"): desvantagem em FOR e DES. */
  const semTreinoEmArmadura = (): string | null =>
    armadura && categoriaDaArmadura && !treinoEmArmadura.has(categoriaDaArmadura)
      ? `armadura sem treino (${armadura.equipamento.name})`
      : null

  // ---- Salvaguardas, testes e perícias ----
  /** Efeitos de d20 que valem para este teste (pela lista de atributos e de perícias). */
  const efeitosDoTeste = (alvo: 'savingThrow' | 'abilityCheck', a: Atributo, p?: Pericia) =>
    doAlvo(alvo, 'd20Test').filter(({ efeito: e }) => {
      if (e.skills?.length) return !!p && e.skills.includes(p)
      if (e.abilities?.length) return e.abilities.includes(a)
      return true
    })

  const salvaguardas = Object.fromEntries(
    ATRIBUTOS.map((a) => {
      const origens = salvaguardasDe.get(a)
      const partes: Parte[] = [parteDoMod(a)]
      const lembretes: string[] = []
      if (origens)
        partes.push({
          rotulo: `proficiência (${origens.join(', ')})`,
          valor: prof,
          formato: 'sinal',
        })
      const c = coletor(a)
      somar(efeitosDoTeste('savingThrow', a), partes, lembretes, c)
      partes.push(...parteDeExaustao())
      partes.push(...ajustes('savingThrow', a))
      return [a, { treino: origens ? 'proficient' : 'none', bonus: numero(partes, lembretes, c) }]
    }),
  ) as Numeros['salvaguardas']

  const testesDeAtributo = Object.fromEntries(
    ATRIBUTOS.map((a) => {
      const partes: Parte[] = [parteDoMod(a)]
      const lembretes: string[] = []
      const c = coletor(a)
      somar(efeitosDoTeste('abilityCheck', a), partes, lembretes, c)
      partes.push(...parteDeExaustao())
      partes.push(...ajustes('abilityCheck', a))
      return [a, numero(partes, lembretes, c)]
    }),
  ) as Numeros['testesDeAtributo']

  /** Vantagem e desvantagem sem `when` num teste (para a passiva: +5 / −5). */
  const vantagens = (lista: EfeitoDaFonte[]) => ({
    vantagem: lista.some((x) => !x.efeito.when && x.efeito.mode === 'advantage'),
    desvantagem: lista.some((x) => !x.efeito.when && x.efeito.mode === 'disadvantage'),
  })

  const pericias = Object.fromEntries(
    PERICIAS.map((p) => {
      const a = ATRIBUTO_DA_PERICIA[p]
      const treino = periciasDe.get(p)
      const partes: Parte[] = [parteDoMod(a)]
      const lembretes: string[] = []
      if (treino)
        partes.push({
          rotulo: `${treino.treino === 'expert' ? 'proficiência ×2' : 'proficiência'} (${[...new Set(treino.origens)].join(', ')})`,
          valor: treino.treino === 'expert' ? 2 * prof : prof,
          formato: 'sinal',
        })
      const c = coletor(a)
      somar(efeitosDoTeste('abilityCheck', a, p), partes, lembretes, c)
      partes.push(...parteDeExaustao())
      partes.push(...ajustes('abilityCheck', p))
      return [p, { treino: treino?.treino ?? 'none', bonus: numero(partes, lembretes, c) }]
    }),
  ) as Numeros['pericias']

  const passiva = (p: 'perception' | 'investigation' | 'insight') => {
    const partes: Parte[] = [
      { rotulo: '10', valor: 10, formato: 'oculto' },
      // A passiva não é um teste de d20: sem a penalidade da exaustão.
      {
        rotulo: NOME_DA_PERICIA[p],
        valor: pericias[p].bonus.valor + penalExaustao,
        formato: 'sinal',
      },
    ]
    const lembretes: string[] = []
    const { vantagem, desvantagem } = vantagens(
      efeitosDoTeste('abilityCheck', ATRIBUTO_DA_PERICIA[p], p),
    )
    if (vantagem !== desvantagem)
      partes.push({ rotulo: vantagem ? 'vantagem' : 'desvantagem', valor: vantagem ? 5 : -5 })
    somar(
      doAlvo('passive').filter((x) => !x.efeito.skills?.length || x.efeito.skills.includes(p)),
      partes,
      lembretes,
    )
    partes.push(...ajustes('passive', p))
    return numero(partes, lembretes)
  }
  const passivas = {
    perception: passiva('perception'),
    investigation: passiva('investigation'),
    insight: passiva('insight'),
  }

  // ---- Iniciativa ----
  const iniciativa = (() => {
    const partes: Parte[] = [parteDoMod('dex')]
    const lembretes: string[] = []
    const c = coletor('dex')
    somar(doAlvo('initiative', 'd20Test'), partes, lembretes, c)
    partes.push(...parteDeExaustao())
    partes.push(...ajustes('initiative'))
    return numero(partes, lembretes, c)
  })()

  // ---- PV máximo ----
  const pvMaximo = (() => {
    const dosNiveis = d.identity.classes.reduce(
      (t, c) => t + c.hpByLevel.reduce((s, pv) => s + pv, 0),
      0,
    )
    const partes: Parte[] = [
      { rotulo: 'PV dos níveis', valor: dosNiveis, formato: 'simples' },
      {
        rotulo: `CON ${comSinal(mod('con'))} × ${nivel} ${nivel === 1 ? 'nível' : 'níveis'}`,
        valor: mod('con') * nivel,
        formato: 'oculto',
      },
    ]
    const lembretes: string[] = []
    for (const f of validas) {
      if (!f.hpBonus || !f.nivelDaClasse || f.nivelDaClasse < 3) continue
      const v =
        (f.hpBonus.atLevel3 ?? 0) + (f.hpBonus.perClassLevelAfter ?? 0) * (f.nivelDaClasse - 3)
      partes.push({ rotulo: f.nome, valor: v })
    }
    // Quem tem `hpBonus` já entrou acima (os efeitos `hpMax` do mesmo registro repetem a conta).
    somar(
      doAlvo('hpMax').filter((x) => !x.fonte.hpBonus),
      partes,
      lembretes,
    )
    partes.push(...ajustes('hpMax'))
    const n = numero(partes, lembretes)
    return { ...n, valor: Math.max(1, n.valor) }
  })()

  // ---- CA (12.8): todas as fórmulas, vale a maior ----
  const avisos: string[] = []
  const treinadoNaArmadura =
    !armadura || !categoriaDaArmadura || treinoEmArmadura.has(categoriaDaArmadura)
  if (armadura && !treinadoNaArmadura)
    avisos.push(
      `Sem treino com ${armadura.equipamento.name}: desvantagem em testes de FOR e DES e não conjura.`,
    )
  const escudoVale = !!escudo && treinoEmArmadura.has('shield')
  if (escudo && !escudoVale)
    avisos.push(`Sem treino com ${escudo.equipamento.name}: o escudo não soma na CA.`)

  const ca = (() => {
    const dex = mod('dex')
    const candidatas: Parte[][] = []
    if (armadura) {
      const e = armadura.equipamento.data
      const teto = e.dexCap === null || e.dexCap === undefined ? Infinity : e.dexCap
      const daDes = Math.min(dex, teto)
      candidatas.push([
        { rotulo: armadura.equipamento.name, valor: e.baseAc ?? 10, formato: 'simples' },
        ...(teto === 0 ? [] : [{ rotulo: 'DES', valor: daDes, formato: 'simples' as const }]),
      ])
    } else
      candidatas.push([
        { rotulo: 'Sem armadura', valor: 10, formato: 'simples' },
        { rotulo: 'DES', valor: dex, formato: 'simples' },
      ])
    const comEscudo = (partes: Parte[], permite = true) =>
      escudoVale && permite
        ? [
            ...partes,
            {
              rotulo: escudo!.equipamento.name,
              valor: escudo!.equipamento.data.acBonus ?? 2,
              formato: 'simples' as const,
            },
          ]
        : partes
    const comuns = candidatas.map((c) => comEscudo(c))
    for (const f of validas) {
      const fo = f.acFormula
      if (!fo) continue
      if (fo.requires?.noArmor && armadura) continue
      if (fo.requires?.noShield && escudo) continue
      comuns.push(
        comEscudo(
          [
            { rotulo: f.nome, valor: fo.base, formato: 'simples' },
            ...fo.add.map((a) => ({
              rotulo: NOME_DO_ATRIBUTO[a].sigla,
              valor: mod(a),
              formato: 'simples' as const,
            })),
          ],
          fo.allowsShield !== false,
        ),
      )
    }
    const soma = (ps: Parte[]) => ps.reduce((t, p) => t + p.valor, 0)
    const partes = [...comuns.reduce((m, c) => (soma(c) > soma(m) ? c : m))]
    const lembretes: string[] = []
    const efeitosDeCa = doAlvo('ac')
    for (const x of efeitosDeCa) {
      const v = valorDe(x.efeito.value)
      if (x.efeito.when || v === null) lembretes.push(lembrete(x))
      else if (x.efeito.mode === 'bonus')
        partes.push({ rotulo: x.fonte.nome, valor: v, formato: 'sinal' })
      else if (x.efeito.mode === 'penalty')
        partes.push({ rotulo: x.fonte.nome, valor: -v, formato: 'sinal' })
      else if (x.efeito.mode === 'setMin' && soma(partes) < v)
        partes.push({
          rotulo: `${x.fonte.nome} (mín. ${v})`,
          valor: v - soma(partes),
          formato: 'simples',
        })
      else if (x.efeito.mode !== 'setMin') lembretes.push(lembrete(x))
    }
    // O que vale contra você (Paralisado: ataques com vantagem): só lembrete, a CA não muda.
    for (const x of efeitos.filter(
      (x) =>
        x.efeito.side === 'against' &&
        (x.efeito.target === 'attackRoll' || x.efeito.target === 'critical'),
    ))
      lembretes.push(
        `Ataques contra você: ${
          x.efeito.mode === 'autoCrit'
            ? 'crítico automático'
            : x.efeito.mode === 'advantage'
              ? 'vantagem'
              : x.efeito.mode === 'disadvantage'
                ? 'desvantagem'
                : x.efeito.mode
        }${x.efeito.when ? ` · ${x.efeito.when}` : ''} (${x.fonte.nome})`,
      )
    partes.push(...ajustes('ac'))
    return numero(partes, lembretes)
  })()

  // ---- Tamanho ----
  const especie = daRef(cat, d.identity.speciesRef, 'species')
  const opcoesDeTamanho = (especie?.data.sizeOptions ?? []).filter((t): t is Tamanho =>
    (TAMANHOS as readonly string[]).includes(t),
  )
  const tamanho: Numeros['tamanho'] = opcoesDeTamanho.length
    ? {
        valor: opcoesDeTamanho.includes(d.manual.size) ? d.manual.size : opcoesDeTamanho[0],
        opcoes: opcoesDeTamanho,
        doCatalogo: true,
      }
    : { valor: d.manual.size, opcoes: [...TAMANHOS], doCatalogo: false }

  // ---- Deslocamento ----
  const zeraDeslocamento = doAlvo('speed').find(
    (x) =>
      !x.efeito.when &&
      x.efeito.mode === 'set' &&
      valorDe(x.efeito.value) === 0 &&
      (!x.efeito.movement || x.efeito.movement === 'walk'),
  )
  const deslocamento = (() => {
    const partes: Parte[] = especie
      ? [{ rotulo: especie.name, valor: especie.data.speedMeters, formato: 'simples' }]
      : [{ rotulo: 'Deslocamento da ficha', valor: d.manual.speedMeters.walk, formato: 'simples' }]
    const lembretes: string[] = []
    const efeitosDeDesl = doAlvo('speed').filter(
      (x) => !x.efeito.movement || x.efeito.movement === 'walk',
    )
    // "Vira" (Elfo da Floresta: 10,5 m) troca a base.
    for (const x of efeitosDeDesl.filter((x) => !x.efeito.when && x.efeito.mode === 'set')) {
      const v = valorDe(x.efeito.value)
      if (v !== null) partes.splice(0, 1, { rotulo: x.fonte.nome, valor: v, formato: 'simples' })
    }
    somar(
      efeitosDeDesl.filter(
        (x) =>
          x.efeito.mode !== 'set' && x.efeito.mode !== 'setMin' && x.efeito.mode !== 'multiply',
      ),
      partes,
      lembretes,
    )
    const forca = atributos.str.valor.valor
    const minimo = armadura?.equipamento.data.strMinimum
    if (minimo && forca < minimo)
      partes.push({ rotulo: `${armadura!.equipamento.name} sem FOR ${minimo}`, valor: -3 })
    for (const x of efeitosDeDesl.filter((x) => !x.efeito.when && x.efeito.mode === 'setMin')) {
      const v = valorDe(x.efeito.value)
      const atual = partes.reduce((t, p) => t + p.valor, 0)
      if (v !== null && atual < v)
        partes.push({ rotulo: `${x.fonte.nome} (mín. ${decimal(v)} m)`, valor: v - atual })
    }
    // "Multiplica" (Velocidade: ×2) vale sobre o deslocamento já somado.
    for (const x of efeitosDeDesl.filter((x) => !x.efeito.when && x.efeito.mode === 'multiply')) {
      const v = valorDe(x.efeito.value)
      const atual = partes.reduce((t, p) => t + p.valor, 0)
      if (v !== null)
        partes.push({ rotulo: `${x.fonte.nome} (×${decimal(v)})`, valor: atual * (v - 1) })
    }
    partes.push(
      ...(parteDeExaustao().length
        ? [{ rotulo: `Exaustão ${exaustao}`, valor: -1.5 * exaustao }]
        : []),
    )
    partes.push(...ajustes('speed'))
    // Agarrado, Impedido, Paralisado, Petrificado e Inconsciente: deslocamento 0, sem exceção.
    if (zeraDeslocamento) {
      const atual = partes.reduce((t, p) => t + p.valor, 0)
      partes.push({ rotulo: `${zeraDeslocamento.fonte.nome} (deslocamento 0)`, valor: -atual })
    }
    const n = numero(partes, lembretes)
    return { ...n, valor: Math.max(0, n.valor) }
  })()

  const outros: Numeros['deslocamento'] = { walk: deslocamento }
  for (const kind of zeraDeslocamento ? [] : (['swim', 'climb', 'fly', 'burrow'] as const)) {
    const candidatos: Parte[] = []
    if (!especie && d.manual.speedMeters[kind] !== undefined)
      candidatos.push({ rotulo: 'Ficha', valor: d.manual.speedMeters[kind]!, formato: 'simples' })
    for (const f of validas)
      for (const s of f.grants?.speeds ?? [])
        if (s.kind === kind)
          candidatos.push({
            rotulo: f.nome,
            valor: s.meters === 'equalWalk' ? deslocamento.valor : s.meters,
            formato: 'simples',
          })
    if (candidatos.length) {
      const maior = candidatos.reduce((m, c) => (c.valor > m.valor ? c : m))
      outros[kind] = numero([maior])
    }
  }

  // ---- Sentidos e defesas do catálogo (os manuais somam na tela) ----
  const sentidos = new Map<SentidoDoCatalogo['kind'], SentidoDoCatalogo>()
  const sentido = (s: SentidoDoCatalogo) => {
    const atual = sentidos.get(s.kind)
    if (!atual || s.metros > atual.metros) sentidos.set(s.kind, s)
  }
  for (const f of validas)
    f.grants?.senses?.forEach((s) => sentido({ kind: s.kind, metros: s.meters, origem: f.nome }))
  for (const x of doAlvo('sense'))
    if (!x.efeito.when && x.efeito.mode === 'set' && x.efeito.senseKind && x.efeito.rangeMeters)
      sentido({ kind: x.efeito.senseKind, metros: x.efeito.rangeMeters, origem: x.fonte.nome })

  const defesas: DefesaDoCatalogo[] = []
  const defesa = (type: DefesaDoCatalogo['type'], texto: string, origem: string) => {
    if (!defesas.some((x) => x.type === type && x.texto === texto))
      defesas.push({ type, texto, origem })
  }
  const nomeDoDano = (t: string) => NOME_DO_TIPO_DE_DANO[t] ?? t
  for (const f of validas)
    f.grants?.resistances?.forEach((t) => defesa('resistance', nomeDoDano(t), f.nome))
  for (const x of efeitos) {
    const e = x.efeito
    if (e.when) continue
    if (
      e.target === 'damageTaken' &&
      (e.mode === 'resistance' || e.mode === 'immunity' || e.mode === 'vulnerability')
    )
      e.damageTypes?.forEach((t) =>
        defesa(e.mode as DefesaDoCatalogo['type'], nomeDoDano(t), x.fonte.nome),
      )
    if (e.target === 'conditionImmunity' && e.mode === 'immunity' && typeof e.value === 'string')
      defesa('immunity', CONDICAO[e.value as Condicao]?.nome ?? e.value, x.fonte.nome)
  }

  // ---- Conjuração (12.11): CD e ataque por atributo; o padrão é o da 1ª classe que conjura ----
  const queConjuram = d.identity.classes.flatMap((c) => {
    const classe = daRef(cat, c.ref, 'class')
    const conj = classe?.data.spellcasting
    return classe && conj ? [{ nivel: c.level, classe, conj }] : []
  })
  const conjuradora = queConjuram[0]?.classe
  const atributoDeConjuracao = queConjuram[0]?.conj.ability ?? d.manual.spellcastingAbility
  const parteDaProf: Parte = { rotulo: 'proficiência', valor: prof, formato: 'sinal' }
  const cdEAtaque = (a: Atributo): CdEAtaque => {
    const cd = (() => {
      const partes: Parte[] = [
        { rotulo: '8', valor: 8, formato: 'oculto' },
        parteDaProf,
        parteDoMod(a),
      ]
      const lembretes: string[] = []
      somar(doAlvo('spellSaveDc'), partes, lembretes)
      partes.push(...ajustes('spellSaveDc'))
      return numero(partes, lembretes)
    })()
    const ataque = (() => {
      const partes: Parte[] = [parteDaProf, parteDoMod(a)]
      const lembretes: string[] = []
      const c = coletor(a)
      somar(doAlvo('spellAttack'), partes, lembretes, c)
      partes.push(...parteDeExaustao())
      partes.push(...ajustes('spellAttack'))
      return numero(partes, lembretes, c)
    })()
    return { cd, ataque }
  }
  const porAtributo = Object.fromEntries(
    ATRIBUTOS.map((a) => [a, cdEAtaque(a)]),
  ) as Numeros['conjuracao']['porAtributo']
  const { cd, ataque: ataqueDeMagia } = porAtributo[atributoDeConjuracao]
  const linhaDa = (classe: RegistroDoConteudo<'class'>, n: number) =>
    classe.data.progression.find((p) => p.level === n)
  const porClasse: ConjuracaoDaClasse[] = queConjuram.map(({ nivel: n, classe, conj }) => ({
    classe: classe.slug,
    nome: classe.name,
    atributo: conj.ability,
    ...porAtributo[conj.ability],
    preparadas: linhaDa(classe, n)?.preparedSpells ?? 0,
  }))

  // ---- Espaços de magia (12.2): a tabela da classe; com duas ou mais, a da multiclasse ----
  const nove = (v: unknown) =>
    Array.from({ length: 9 }, (_, i) => (Array.isArray(v) ? Number(v[i]) || 0 : 0))
  const comuns = queConjuram.filter((x) => x.conj.progression !== 'pact')
  let espacosDeMagia = nove(null)
  let origemDosEspacos = ''
  if (comuns.length === 1) {
    const { nivel: n, classe } = comuns[0]
    espacosDeMagia = nove(linhaDa(classe, n)?.slots)
    origemDosEspacos = `${classe.name} ${n}`
  } else if (comuns.length > 1) {
    // Bardo, Clérigo, Druida, Feiticeiro e Mago inteiros; Paladino e Patrulheiro pela metade
    // (para cima); um terço para baixo nas subclasses que conjuram.
    const nivelDeConjurador = comuns.reduce(
      (t, { nivel: n, conj }) =>
        t +
        (conj.progression === 'full'
          ? n
          : conj.progression === 'half'
            ? Math.ceil(n / 2)
            : Math.floor(n / 3)),
      0,
    )
    const tabela = daRef(cat, REF_DOS_ESPACOS_DA_MULTICLASSE, 'table')
    const linha = tabela?.data.rows.find((r) => Number(r.level) === nivelDeConjurador)
    espacosDeMagia = nove(linha?.slots)
    origemDosEspacos = `Multiclasse: nível de conjurador ${nivelDeConjurador}`
  }
  const bruxo = queConjuram.find((x) => x.conj.progression === 'pact')
  const pacto = bruxo ? linhaDa(bruxo.classe, bruxo.nivel)?.pactSlots : undefined

  // ---- Recursos (máximo pelo nível da classe dona) e Ataque Extra ----
  const maximoDe = (max: Usos, nivelDaFonte: number): number => {
    if (typeof max === 'number') return max
    if (max === 'profBonus') return prof
    if ('byLevel' in max) return peloNivel(max.byLevel, nivelDaFonte) ?? 0
    if ('counter' in max) return contador(max.counter)
    if ('perClassLevel' in max) return max.perClassLevel * nivelDaFonte
    return Math.max(max.min, mod(max.ability))
  }
  const recursos = new Map<string, RecursoDaFicha>()
  for (const f of validas) {
    for (const r of f.resources ?? [])
      if (!recursos.has(r.id))
        recursos.set(r.id, {
          id: r.id,
          nome: r.name,
          maximo: maximoDe(r.max, f.nivelDaClasse ?? nivel),
          recarga: peloNivel(r.rechargeFromLevel, f.nivelDaClasse ?? nivel) ?? r.recharge,
          parcial: r.partialRecharge
            ? { em: r.partialRecharge.on, quantidade: r.partialRecharge.amount }
            : undefined,
          origem: f.nome,
        })
    // Conjuração grátis sem recurso da classe (talento, espécie): um contador só dela.
    for (const g of f.grants?.spells ?? []) {
      const livre = g.freeCasts
      if (!livre || livre.resource || recursos.has(`livre:${g.slug}`)) continue
      const nomeDaMagia = buscar(cat, 'spell', g.slug, g.origin ?? f.origem)?.name ?? g.slug
      recursos.set(`livre:${g.slug}`, {
        id: `livre:${g.slug}`,
        nome: `${nomeDaMagia} (grátis)`,
        maximo: maximoDe(livre.uses, f.nivelDaClasse ?? nivel),
        recarga: livre.recharge,
        origem: f.nome,
      })
    }
  }
  // Itens com cargas: o contador vale mesmo guardado na mochila.
  for (const f of fontes)
    if (f.item && f.charges && typeof f.charges.max === 'number')
      recursos.set(`carga:${f.item.id}`, {
        id: `carga:${f.item.id}`,
        nome: f.nome,
        maximo: f.charges.max,
        recarga: f.charges.recharge ?? 'none',
        carga: { recupera: f.charges.regain },
        origem: 'Item mágico',
      })

  const ligadasAgora = new Set(d.activations.filter((a) => a.active).map((a) => a.id))
  const ativacoes: AtivacaoDaFicha[] = validas
    .filter((f) => f.tipo !== 'activation')
    .flatMap((f) =>
      (f.activations ?? []).map(({ ativacao, via, magiaId }) => ({
        id: ativacao.id,
        nome: ativacao.name,
        origem: f.nome,
        via,
        magiaId,
        ativacao,
        nivelDaClasse: f.nivelDaClasse,
        ligada: ligadasAgora.has(ativacao.id),
      })),
    )
  const ataquesPorAcao = Math.max(1, ...validas.map((f) => f.attacksPerAction ?? 1))

  // ---- Carga (12.10) ----
  const forca = atributos.str.valor.valor
  const multiplicador = MULTIPLICADOR_DE_CARGA[tamanho.valor]
  const capacidade: Numero = {
    valor: forca * 7.5 * multiplicador,
    partes: [
      {
        rotulo: `FOR ${forca} × 7,5 kg${multiplicador === 1 ? '' : ` × ${decimal(multiplicador)} (${NOME_DO_TAMANHO[tamanho.valor]})`}`,
        valor: 0,
        formato: 'oculto',
      },
    ],
    lembretes: [],
  }

  // Efeitos de ataque e de dano (ativações, itens, condições) e os ajustes, para `ataques.ts`.
  const efeitosDeRolagem: EfeitoDaRolagem[] = [
    ...efeitos
      .filter((x) => x.efeito.target === 'attackRoll' || x.efeito.target === 'damageRoll')
      .map(({ efeito: e, fonte }): EfeitoDaRolagem => {
        const v = valorDe(e.value)
        return {
          alvo: e.target as 'attackRoll' | 'damageRoll',
          modo: e.mode,
          valor: v ?? undefined,
          dado: typeof e.value === 'string' && /^\d*d\d+$/i.test(e.value) ? e.value : undefined,
          origem: fonte.nome,
          quando: e.when,
          attackKind: e.attackKind,
          abilities: e.abilities,
          damageTypes: e.damageTypes,
          lado: e.side === 'against' ? 'against' : 'self',
        }
      }),
    ...efeitosDosAjustes(d),
  ]
  if (exaustao >= 6) avisos.push('Exaustão nível 6: o personagem morre.')

  const listaDe = (m: Map<string, ItemDeProficiencia>) => [...m.values()]

  return {
    doCatalogo: true,
    nivel,
    proficiencia: {
      valor: prof,
      partes: [{ rotulo: `nível ${nivel}`, valor: 0, formato: 'oculto' }],
      lembretes: [],
    },
    atributos,
    testesDeAtributo,
    salvaguardas,
    pericias,
    passivas,
    iniciativa,
    ca,
    pvMaximo,
    deslocamento: outros,
    deslocamentoDoCatalogo: !!especie,
    tamanho,
    sentidos: [...sentidos.values()],
    defesas,
    proficiencias: {
      armor: listaDe(listas.armor),
      weapon: listaDe(listas.weapon),
      tool: listaDe(listas.tool),
      language: listaDe(listas.language),
    },
    conjuracao: {
      atributo: atributoDeConjuracao,
      doCatalogo: !!conjuradora,
      cd,
      ataque: ataqueDeMagia,
      porAtributo,
      porClasse,
    },
    espacos: {
      doCatalogo: d.identity.classes.some((c) => !!daRef(cat, c.ref, 'class')),
      // Sem classe do catálogo, valem os espaços digitados na ficha.
      magia: d.identity.classes.some((c) => !!daRef(cat, c.ref, 'class'))
        ? espacosDeMagia
        : NIVEIS_DE_MAGIA.map((n) => d.manual.slotsMax[n]),
      pacto: pacto ? { quantidade: pacto.count, nivel: pacto.level } : null,
      origem: origemDosEspacos,
    },
    // Recurso com máximo 0 ainda não chegou (Surto de Ação antes do nível 2).
    recursos: [...recursos.values()].filter((r) => r.maximo > 0),
    ativacoes,
    armaduraPesada: categoriaDaArmadura === 'heavy',
    exaustao: { nivel: exaustao, penalidadeD20: penalExaustao, morte: exaustao >= 6 },
    semTreinoEmArmadura: semTreinoEmArmadura(),
    efeitosDeRolagem,
    ataquesPorAcao,
    carga: { capacidade },
    avisos,
  }
}
