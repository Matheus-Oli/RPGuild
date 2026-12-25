import type { FiltrosDaListagem, Ref, RegistroDoConteudo, TipoDoConteudo } from '@/lib/api/conteudo'
import { ATRIBUTOS, PERICIAS, type Atributo } from '../dados'
import type { Numeros } from '../motor'
import { NOME_DA_PERICIA, NOME_DO_ATRIBUTO } from '../textos'
import { doMapa, useRegistros, useRegistrosDoTipo } from './catalogo'
import {
  valoresDa,
  type ComEscolhas,
  type EscolhaAtiva,
  type RegistrosDasEscolhas,
} from './escolhas'

/** As opções de uma escolha, do jeito que a tela mostra. */
export interface OpcaoNaTela {
  valor: string
  rotulo: string
  /** Linha pronta do catálogo (magia, talento, característica). */
  resumo?: string
  /** Texto completo, para o "ver mais". */
  descricao?: string
  /** Pré-requisito não cumprido: só avisa (o "Subir de nível" não bloqueia). */
  aviso?: string
}

/** O que muda nas opções fora do nível 1 (o "Subir de nível"). */
export interface ExtrasDasOpcoes {
  /** O maior nível de magia que a classe conjura no nível novo (sem ele: só nível 1). */
  nivelMaximoDeMagia?: number
  /** O nível da classe: opções de característica com pré-requisito só avisam, não somem. */
  nivelDaClasse?: number
  aviso?: (r: RegistroDoConteudo) => string | null
}

const TIPO_DO_KIND: Partial<Record<string, TipoDoConteudo>> = {
  tool: 'equipment',
  equipment: 'equipment',
  weaponMastery: 'equipment',
  language: 'language',
  feat: 'feat',
  spell: 'spell',
  subspecies: 'subspecies',
}

const lista = (v: unknown) => ([] as unknown[]).concat(v ?? []).map(String)

/** A arma é de uma categoria em que a classe tem treino (Maestria em Arma "proficient"). */
function temTreinoNaArma(arma: RegistroDoConteudo<'equipment'>, armas: string[]) {
  const d = arma.data
  const marcial = d.weaponCategory === 'martial'
  const props = d.properties ?? []
  return (
    armas.includes(arma.slug) ||
    (d.weaponCategory === 'simple' && armas.includes('simple')) ||
    (marcial && armas.includes('martial')) ||
    (marcial && armas.includes('martialLight') && props.includes('light')) ||
    (marcial &&
      armas.includes('martialFinesseOrLight') &&
      (props.includes('light') || props.includes('finesse')))
  )
}

/** Confere um registro com os campos do filtro que a listagem não filtra (toolCategory etc.). */
function bateComFiltro(
  r: RegistroDoConteudo,
  filtro: Record<string, unknown>,
  armasDaClasse: string[],
  nivelDaClasse?: number,
) {
  const data = r.data as unknown as Record<string, unknown>
  for (const [k, v] of Object.entries(filtro)) {
    if (
      ['type', 'kind', 'classes', 'level', 'minLevel', 'maxLevel', 'maxSlotLevel'].includes(k) ||
      (k === 'category' && !Array.isArray(v))
    )
      continue
    if (k === 'exclude') {
      if (lista(v).includes(String(data.key)) || lista(v).includes(r.slug)) return false
      continue
    }
    if (k === 'category' && Array.isArray(v)) {
      if (!lista(v).includes(String(data.category))) return false
      continue
    }
    if (k === 'castingTime') {
      if ((data.castingTime as { action?: string } | undefined)?.action !== v) return false
      continue
    }
    if (k === 'proficient') {
      if (v && !temTreinoNaArma(r as RegistroDoConteudo<'equipment'>, armasDaClasse)) return false
      continue
    }
    if (k === 'optionOf') {
      if (data.optionOf !== v) return false
      // Subindo de nível, o pré-requisito só avisa (aviso da opção).
      if (nivelDaClasse) continue
      // Nível 1: só as opções sem pré-requisito de nível maior nem de outra característica.
      const pre = data.prerequisites as
        { classLevel?: { level: number }; feature?: string; cantrip?: unknown } | undefined
      if ((pre?.classLevel?.level ?? 1) > 1 || pre?.feature || pre?.cantrip) return false
      continue
    }
    if (!lista(v).includes(String(data[k]))) return false
  }
  return true
}

const opcaoDoRegistro = (r: RegistroDoConteudo): OpcaoNaTela => ({
  valor: r.slug,
  rotulo: r.name,
  resumo:
    r.origin === 'homebrew'
      ? ['Criado pelo mestre', r.data.summary].filter(Boolean).join(' · ')
      : r.data.summary,
  descricao: r.data.description,
})

/**
 * As opções de uma escolha: lista fechada (nomes do catálogo, das perícias, dos atributos ou das
 * opções internas), filtro do catálogo ou as de outra escolha (o Mago prepara do grimório).
 * undefined enquanto carrega.
 */
export function useOpcoesDaEscolha(
  a: EscolhaAtiva,
  e: ComEscolhas,
  regs: RegistrosDasEscolhas,
  numeros: Numeros | undefined,
  /** Valores que não podem ser escolhidos de novo (o talento de origem, a magia que já tem). */
  excluir: string[] = [],
  extras: ExtrasDasOpcoes = {},
): OpcaoNaTela[] | undefined {
  const { kind, from } = a.escolha
  const fechada = Array.isArray(from) ? from : null
  const deOutra = !Array.isArray(from) && 'choice' in from ? from.choice : null
  const filtro = !Array.isArray(from) && 'filter' in from ? from.filter : null
  const tipos = lista(filtro?.type)

  // Lista fechada (ou "as da outra escolha"): nomes pelo lote.
  const slugsFechados = deOutra
    ? valoresDa(e, { ...a, chave: `${a.prefixo}:${deOutra}`, fixo: undefined })
    : fechada
  const tipoFechado = deOutra ? 'spell' : TIPO_DO_KIND[kind]
  const refsFechadas: Ref[] =
    slugsFechados && tipoFechado
      ? slugsFechados.map((slug) => ({ type: tipoFechado, slug, origin: '2024' }))
      : []
  const fechados = useRegistros(refsFechadas)

  // Filtro: a listagem do tipo (com os filtros que a API aceita) e os registros completos.
  const lista$ = (() => {
    if (!filtro || filtro.proficientSkills) return null
    if (tipos.includes('tool')) return { tipo: 'equipment' as const, filtros: { kind: 'tool' } }
    const tipo = tipos[0] as TipoDoConteudo | undefined
    if (!tipo || tipo === 'skill') return null
    const filtros: FiltrosDaListagem = {}
    if (tipo === 'equipment' && filtro.kind) filtros.kind = String(filtro.kind)
    // Várias categorias (Aumento no Valor de Atributo: geral ou de origem): confere abaixo.
    if (tipo === 'feat' && filtro.category && !Array.isArray(filtro.category))
      filtros.category = String(filtro.category)
    if (tipo === 'spell') {
      let classe = filtro.classes ? String(filtro.classes) : undefined
      // "$lista": a classe vem da opção escolhida em outra escolha (Iniciado em Magia).
      if (classe?.startsWith('$')) {
        const irma = `${a.prefixo}:${classe.slice(1)}`
        const escolhida = a.opcoes && (e.escolhas[irma]?.[0] ?? fixoDaIrma(regs, a, irma))
        classe = a.opcoes?.find((o) => o.key === escolhida)?.class
        if (!classe) return { tipo, filtros, esperar: true }
      }
      filtros.class = classe
      // Nível 1 de personagem: só magias de nível 1 (os espaços não passam disso). Subindo de
      // nível, a faixa (minLevel até o maior espaço da classe) é conferida abaixo.
      if (filtro.level !== undefined) filtros.level = Number(filtro.level)
      else if (!extras.nivelMaximoDeMagia) filtros.level = 1
    }
    return { tipo, filtros }
  })()
  const prefixo = lista$?.tipo === 'feature' && regs.classe ? `${regs.classe.slug}-` : undefined
  const filtrados = useRegistrosDoTipo(lista$?.tipo ?? 'skill', lista$?.filtros, {
    habilitado: !!lista$ && !('esperar' in lista$),
    prefixo,
  })

  const armas = regs.classe?.data.grants?.weapons ?? []
  /** Magia entre o minLevel do filtro e o maior espaço da classe (só no "Subir de nível"). */
  const naFaixa = (m: RegistroDoConteudo<'spell'>) => {
    if (!extras.nivelMaximoDeMagia || filtro?.level !== undefined) return true
    const min = typeof filtro?.minLevel === 'number' ? filtro.minLevel : 0
    const max = Math.min(
      extras.nivelMaximoDeMagia,
      typeof filtro?.maxLevel === 'number' ? filtro.maxLevel : 9,
    )
    return m.data.level >= min && m.data.level <= max
  }
  return (() => {
    if (filtro?.proficientSkills) {
      if (!numeros) return undefined
      return PERICIAS.filter(
        (p) => numeros.pericias[p].treino !== 'none' && !excluir.includes(p),
      ).map((p) => ({
        valor: p,
        rotulo: NOME_DA_PERICIA[p],
      }))
    }
    const pericias = PERICIAS.map((p) => ({ valor: p, rotulo: NOME_DA_PERICIA[p] }))
    if (filtro) {
      const soPericias = tipos.length === 1 && tipos[0] === 'skill'
      if (soPericias) return pericias
      if (!lista$ || 'esperar' in lista$) return lista$ ? [] : pericias
      if (!filtrados.registros) return undefined
      // Os do mestre no fim, só na categoria pedida.
      const doMestre =
        lista$.tipo === 'feat'
          ? (regs.talentosDoMestre ?? []).filter((t) =>
              lista(filtro.category ?? t.data.category).includes(t.data.category),
            )
          : []
      const registros = [...filtrados.registros, ...doMestre]
        .filter((r) => bateComFiltro(r, filtro, armas, extras.nivelDaClasse))
        .filter((r) => !excluir.includes(r.slug))
        .filter((r) => r.type !== 'spell' || naFaixa(r as RegistroDoConteudo<'spell'>))
        .map((r) => ({ ...opcaoDoRegistro(r), aviso: extras.aviso?.(r) ?? undefined }))
      return tipos.includes('skill') ? [...pericias, ...registros] : registros
    }
    const slugs = (slugsFechados ?? []).filter((slug) => !excluir.includes(slug))
    if (kind === 'skill' || kind === 'expertise')
      return slugs.map((p) => ({ valor: p, rotulo: NOME_DA_PERICIA[p as never] ?? p }))
    if (kind === 'ability')
      return slugs
        .filter((x): x is Atributo => (ATRIBUTOS as readonly string[]).includes(x))
        .map((x) => ({ valor: x, rotulo: NOME_DO_ATRIBUTO[x].nome }))
    if (kind === 'option')
      return slugs.map((x) => ({
        valor: x,
        rotulo: a.opcoes?.find((o) => o.key === x)?.label ?? x,
      }))
    if (!tipoFechado) return slugs.map((x) => ({ valor: x, rotulo: x }))
    if (!fechados.mapa) return undefined
    return slugs.map((slug) => {
      const r = doMapa(fechados.mapa, { type: tipoFechado, slug, origin: '2024' })
      return r ? opcaoDoRegistro(r) : { valor: slug, rotulo: slug }
    })
  })()
}

/** O valor fixo de uma escolha irmã (a lista do Iniciado em Magia que vem do antecedente). */
function fixoDaIrma(regs: RegistrosDasEscolhas, a: EscolhaAtiva, irma: string) {
  const feat = regs.antecedente?.data.feat
  if (!feat || `feat:${feat.slug}:` !== `${a.prefixo}:` || !Array.isArray(feat.option))
    return undefined
  return irma.startsWith(a.prefixo) ? String(feat.option[0]) : undefined
}
