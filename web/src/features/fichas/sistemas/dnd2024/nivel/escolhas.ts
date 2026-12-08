import type { Escolha, RegistroDoConteudo } from '@/lib/api/conteudo'
import type { Obter } from '../criacao/catalogo'
import {
  opcoesDoRegistro,
  quantidadeNoNivel,
  type EscolhaAtiva,
  type PassoDaEscolha,
  type RegistrosDasEscolhas,
} from '../criacao/escolhas'
import type { DadosDnd2024 } from '../dados'
import { slugsDaLinha } from '../motor/catalogo'
import type { EstadoDoNivel } from './estado'

/**
 * As escolhas que o nível novo pede (12.2), com a chave da 12.16: as das características que
 * chegam nele, as que crescem com a tabela da classe (Invocações, truques, magias preparadas,
 * grimório), as marcadas para o nível (`atLevel`, `atClassLevel`) e, ao entrar numa classe nova,
 * as de `multiclass.choices`. Os talentos escolhidos trazem as escolhas deles.
 */

export interface RegistrosDoNivel extends RegistrosDasEscolhas {
  /** O nível da classe depois de subir. */
  nivel: number
  /** Entrando numa classe nova (multiclasse). */
  novaClasse: boolean
  subclasse: RegistroDoConteudo<'subclass'> | null
  /** As características da classe e da subclasse até o nível novo, pelo slug. */
  porSlug: ReadonlyMap<string, RegistroDoConteudo<'feature'>>
  obter: Obter
}

/** Uma característica da progressão e o nível da linha em que ela aparece. */
export interface CaracteristicaDaLinha {
  caracteristica: RegistroDoConteudo<'feature'>
  nivel: number
  daSubclasse: boolean
}

/** As características da classe e da subclasse até o nível (na ordem da tabela). */
export function caracteristicasAte(r: RegistrosDoNivel, ate: number): CaracteristicaDaLinha[] {
  const linhas: CaracteristicaDaLinha[] = []
  const juntar = (progressao: { level: number; features: unknown[] }[], daSubclasse: boolean) => {
    for (const p of progressao)
      if (p.level <= ate)
        for (const slug of slugsDaLinha(p)) {
          const f = r.porSlug.get(slug)
          if (f) linhas.push({ caracteristica: f, nivel: p.level, daSubclasse })
        }
  }
  juntar(r.classe?.data.progression ?? [], false)
  juntar(r.subclasse?.data.progression ?? [], true)
  return linhas
}

/** O maior nível de magia que a classe conjura no nível (Pacto: o nível dos espaços dela). */
export function maiorNivelDeMagia(classe: RegistroDoConteudo<'class'> | null, nivel: number) {
  const linha = classe?.data.progression.find((p) => p.level === nivel)
  if (!linha) return 0
  if (linha.pactSlots) return linha.pactSlots.level
  const slots = linha.slots ?? []
  for (let i = slots.length - 1; i >= 0; i--) if (slots[i] > 0) return i + 1
  return 0
}

/** O grimório do Mago (a escolha que começa em 6 e ganha 2 por nível). */
export const doGrimorio = (e: Escolha) => typeof e.choose === 'object' && 'start' in e.choose

/** A escolha de magias preparadas que sai do grimório (`from: { choice: "grimorio" }`). */
const doGrimorioDaClasse = (e: Escolha) =>
  !Array.isArray(e.from) && 'choice' in e.from ? e.from.choice : null

const passoDe = (e: Escolha): PassoDaEscolha =>
  e.kind === 'spell' ? 'magias' : e.kind === 'feat' ? 'talentos' : 'caracteristicas'

export function escolhasDoNivel(
  d: DadosDnd2024,
  e: EstadoDoNivel,
  r: RegistrosDoNivel,
): EscolhaAtiva[] {
  const ativas: EscolhaAtiva[] = []
  const vistos = new Set<string>()
  const classe = r.classe
  if (!classe) return ativas
  const n = r.nivel

  const adicionar = (a: EscolhaAtiva) => {
    if (vistos.has(a.chave) || a.quantidade <= 0) return
    vistos.add(a.chave)
    ativas.push(a)
    // Talento escolhido (Aumento no Valor de Atributo, Estilo de Luta): as escolhas dele.
    if (a.escolha.kind === 'feat') for (const slug of e.escolhas[a.chave] ?? []) talento(slug)
  }

  const talento = (slug: string) => {
    const t = r.talentos.get(slug)
    if (!t) return
    const opcoes = opcoesDoRegistro(t.data)
    for (const escolha of t.data.choices ?? [])
      adicionar({
        chave: `feat:${t.slug}:${escolha.id}`,
        prefixo: `feat:${t.slug}`,
        escolha,
        dono: t.name,
        passo: 'talentos',
        quantidade: quantidadeNoNivel(escolha, classe, 1),
        opcoes,
        doTalento: true,
      })
  }

  if (r.novaClasse)
    for (const escolha of classe.data.multiclass?.choices ?? [])
      adicionar({
        chave: `class:${classe.slug}:${escolha.id}`,
        prefixo: `class:${classe.slug}`,
        escolha,
        dono: classe.name,
        passo: passoDe(escolha),
        quantidade: quantidadeNoNivel(escolha, classe, 1),
      })

  // As do próprio nível primeiro (a Invocação nova antes do Aumento de Atributo repetido).
  const linhas = caracteristicasAte(r, n).sort(
    (a, b) => Number(b.nivel === n) - Number(a.nivel === n),
  )
  for (const { caracteristica: f, nivel: daLinha } of linhas)
    for (const escolha of f.data.choices ?? []) {
      const alvo = escolha.atLevel ?? escolha.atClassLevel
      const agora = quantidadeNoNivel(escolha, classe, n)
      const quantidade =
        alvo !== undefined
          ? alvo === n
            ? agora
            : 0
          : daLinha === n
            ? agora
            : agora - quantidadeNoNivel(escolha, classe, n - 1)
      const chave = `feature:${f.slug}:${escolha.id}`
      const irma = doGrimorioDaClasse(escolha)
      // Preparadas do Mago: as do grimório (o que já tinha + o que entra agora).
      const daIrma = irma
        ? {
            ...escolha,
            from: [
              ...d.spellcasting.spellbook.map((x) => x.slug),
              ...(e.escolhas[`feature:${f.slug}:${irma}`] ?? []),
            ].filter((slug) => {
              const nivel = (escolha.from as { filter?: { level?: number } }).filter?.level
              return nivel === undefined || r.obter('spell', slug)?.data.level === nivel
            }),
          }
        : escolha
      adicionar({
        chave,
        prefixo: `feature:${f.slug}`,
        escolha: daIrma,
        dono: f.name,
        passo: passoDe(escolha),
        quantidade,
        opcoes: opcoesDoRegistro(f.data),
      })
    }
  return ativas
}

/** Os talentos escolhidos neste nível, com a escolha que os deu. */
export function talentosEscolhidos(ativas: EscolhaAtiva[], e: EstadoDoNivel) {
  return ativas
    .filter((a) => a.escolha.kind === 'feat')
    .flatMap((a) => (e.escolhas[a.chave] ?? []).map((slug) => ({ ativa: a, slug })))
}
