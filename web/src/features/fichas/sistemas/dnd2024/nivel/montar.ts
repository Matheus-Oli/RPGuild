import { origemDoSlug, type Ref, type RegistroDoConteudo } from '@/lib/api/conteudo'
import type { Remendo } from '../../../remendo'
import { valoresDa, type EscolhaAtiva } from '../criacao/escolhas'
import {
  ATRIBUTOS,
  PV_FIXO,
  type Atributo,
  type Classe,
  type DadosDnd2024,
  type Magia,
  type RegistroDeNivel,
} from '../dados'
import { comOsProprios } from '../homebrew'
import { danoDaMagia } from '../motor'
import { doGrimorio, talentosEscolhidos, type RegistrosDoNivel } from './escolhas'
import { chaveDoAumento, type EstadoDoNivel } from './estado'

/**
 * A ficha depois do nível novo (para o motor mostrar o "depois" e para gravar ao confirmar) e o
 * "Desfazer último nível". Tudo o que o nível acrescenta fica no registro de `levelUps`.
 */

const mesmaRef = (a: Ref | undefined, b: Ref | undefined) =>
  !!a && !!b && a.type === b.type && a.slug === b.slug && a.origin === b.origin

const refDe = (r: RegistroDoConteudo): Ref => ({ type: r.type, slug: r.slug, origin: r.origin })

/** O PV do nível sem a CON: o fixo da classe ou o dado rolado. */
export const pvDoNivel = (e: EstadoDoNivel, classe: RegistroDoConteudo<'class'>) =>
  e.pv === 'rolado' && e.rolado !== null ? e.rolado : PV_FIXO[classe.data.hitDie]

/** As magias "sempre preparadas" da subclasse que chegam neste nível (todas, se ela é nova). */
export function magiasDaSubclasse(
  r: RegistrosDoNivel,
  subclasseNova: boolean,
): { slug: string; nivel: number }[] {
  return (r.subclasse?.data.alwaysPreparedSpells ?? [])
    .filter((x) => (subclasseNova ? x.level <= r.nivel : x.level === r.nivel))
    .flatMap((x) => x.spells.map((slug) => ({ slug, nivel: x.level })))
}

/** Os "+1" de atributo de um talento com `abilityIncrease` (quantos o jogador marca). */
export function aumentosDoTalento(t: RegistroDoConteudo<'feat'>) {
  const a = t.data.abilityIncrease
  if (!a) return null
  if ('mode' in a) return { total: 2, de: a.from, maximo: a.max, doisEmUm: true }
  return { total: a.choose * a.amount, de: a.from, maximo: a.max, doisEmUm: a.amount > 1 }
}

export interface NivelMontado {
  dados: DadosDnd2024
  registro: RegistroDeNivel
}

export function aplicarNivel(
  d: DadosDnd2024,
  e: EstadoDoNivel,
  ativas: EscolhaAtiva[],
  r: RegistrosDoNivel,
): NivelMontado | null {
  const classe = r.classe
  if (!classe || !e.classe) return null
  const ref = refDe(classe)
  const nivelTotal = d.identity.classes.reduce((t, c) => t + c.level, 0) + 1
  const marca = `n${nivelTotal}`
  const pv = pvDoNivel(e, classe)
  const subclasseNova = !!e.subclasse && !!r.subclasse
  const registro: RegistroDeNivel = {
    level: nivelTotal,
    classRef: ref,
    newClass: r.novaClasse,
    subclassSet: subclasseNova,
    choicesBefore: {},
    featIds: [],
    abilityIncreaseIds: [],
    spellIds: [],
    spellbook: [],
  }

  // Classe: +1 nível e o PV dele; a nova entra com o nível 1 (sem o PV máximo do dado).
  const classes: Classe[] = r.novaClasse
    ? [
        ...d.identity.classes,
        { ref, name: classe.name, level: 1, hitDie: classe.data.hitDie, hpByLevel: [pv] },
      ]
    : d.identity.classes.map((c) =>
        mesmaRef(c.ref, ref)
          ? {
              ...c,
              level: c.level + 1,
              hpByLevel: [...c.hpByLevel, pv],
              subclassRef: subclasseNova ? refDe(r.subclasse!) : c.subclassRef,
            }
          : c,
      )

  // Escolhas (menos as de magia, que vão para `spellcasting`): somam no que já havia.
  const choices = { ...d.choices }
  for (const a of ativas) {
    if (a.escolha.kind === 'spell') continue
    const novos = valoresDa(e, a)
    if (!novos.length) continue
    registro.choicesBefore[a.chave] = d.choices[a.chave] ?? null
    choices[a.chave] = [...(d.choices[a.chave] ?? []), ...novos]
  }

  // Talentos e os aumentos de atributo deles (origem `feat`).
  const feats = [...d.feats]
  const abilityIncreases = [...d.abilityIncreases]
  talentosEscolhidos(ativas, e).forEach(({ ativa, slug }, i) => {
    const t = r.talentos.get(slug)
    const refDoTalento: Ref = t ? refDe(t) : { type: 'feat', slug, origin: origemDoSlug(slug) }
    const id = `talento-${marca}-${i}`
    feats.push({ id, ref: refDoTalento, source: ativa.prefixo, atLevel: nivelTotal })
    registro.featIds.push(id)
    const porAtributo = new Map<Atributo, number>()
    for (const a of e.aumentos[chaveDoAumento(ativa.chave, slug)] ?? [])
      porAtributo.set(a, (porAtributo.get(a) ?? 0) + 1)
    for (const a of ATRIBUTOS) {
      const amount = porAtributo.get(a)
      if (!amount) continue
      const idDoAumento = `aumento-${marca}-${i}-${a}`
      abilityIncreases.push({
        id: idDoAumento,
        ability: a,
        amount,
        source: { kind: 'feat', ref: refDoTalento },
      })
      registro.abilityIncreaseIds.push(idDoAumento)
    }
  })

  // Magias: truques e preparadas da classe, as dos talentos, o grimório e as da subclasse.
  const spells = [...d.spellcasting.spells]
  const spellbook = [...d.spellcasting.spellbook]
  const novaMagia = (m: RegistroDoConteudo<'spell'>, extra: Partial<Magia>) => {
    if (spells.some((s) => s.ref?.slug === m.slug)) return
    const id = `magia-${marca}-${registro.spellIds.length}`
    spells.push({
      id,
      ref: refDe(m),
      name: m.name,
      level: m.data.level,
      prepared: true,
      alwaysPrepared: false,
      source: classe.slug,
      concentration: m.data.concentration,
      damage: danoDaMagia(m, nivelTotal),
      notes: '',
      ...extra,
    })
    registro.spellIds.push(id)
  }
  for (const a of ativas) {
    if (a.escolha.kind !== 'spell') continue
    for (const slug of valoresDa(e, a)) {
      const m = r.obter('spell', slug)
      if (!m) continue
      if (doGrimorio(a.escolha)) {
        if (spellbook.some((x) => x.slug === m.slug)) continue
        spellbook.push(refDe(m))
        registro.spellbook.push(refDe(m))
        continue
      }
      const sempre =
        m.data.level > 0 &&
        (!!(a.doTalento && a.escolha.grantsAs?.alwaysPrepared) ||
          !!(a.escolha as { alwaysPrepared?: boolean }).alwaysPrepared)
      novaMagia(m, { alwaysPrepared: sempre, source: a.doTalento ? a.prefixo : classe.slug })
    }
  }
  for (const { slug } of magiasDaSubclasse(r, subclasseNova)) {
    const m = r.obter('spell', slug, classe.origin)
    if (m) novaMagia(m, { alwaysPrepared: true })
  }

  return {
    dados: comOsProprios({
      ...d,
      identity: { ...d.identity, classes },
      choices,
      feats,
      abilityIncreases,
      spellcasting: { ...d.spellcasting, spells, spellbook },
      levelUps: [...d.levelUps, registro],
    }),
    registro,
  }
}

/** O último nível que dá para desfazer (a classe dele ainda está na ficha). */
export function ultimoNivel(d: DadosDnd2024) {
  const r = d.levelUps.at(-1)
  if (!r) return null
  const classe = d.identity.classes.find((c) => mesmaRef(c.ref, r.classRef))
  if (!classe || (!r.newClass && classe.level < 2)) return null
  return { registro: r, classe }
}

/** A ficha sem o último nível ganho pelo assistente (e o remendo das escolhas dele). */
export function desfazerNivel(d: DadosDnd2024) {
  const ultimo = ultimoNivel(d)
  if (!ultimo) return null
  const { registro: r } = ultimo
  const classes = d.identity.classes.flatMap((c): Classe[] => {
    if (!mesmaRef(c.ref, r.classRef)) return [c]
    if (c.level <= 1) return []
    return [
      {
        ...c,
        level: c.level - 1,
        hpByLevel: c.hpByLevel.slice(0, c.level - 1),
        subclassRef: r.subclassSet ? undefined : c.subclassRef,
      },
    ]
  })
  const choices = { ...d.choices }
  const remendoDasEscolhas: Remendo<DadosDnd2024['choices']> = {}
  for (const [chave, antes] of Object.entries(r.choicesBefore)) {
    if (antes === null) delete choices[chave]
    else choices[chave] = antes
    remendoDasEscolhas[chave] = antes
  }
  const spellbook = [...d.spellcasting.spellbook]
  for (const x of r.spellbook) {
    const i = spellbook.findIndex((s) => mesmaRef(s, x))
    if (i >= 0) spellbook.splice(i, 1)
  }
  const dados: DadosDnd2024 = {
    ...d,
    identity: { ...d.identity, classes },
    choices,
    feats: d.feats.filter((f) => !r.featIds.includes(f.id)),
    abilityIncreases: d.abilityIncreases.filter((a) => !r.abilityIncreaseIds.includes(a.id)),
    spellcasting: {
      ...d.spellcasting,
      spells: d.spellcasting.spells.filter((m) => !r.spellIds.includes(m.id)),
      spellbook,
    },
    levelUps: d.levelUps.slice(0, -1),
  }
  return { dados, remendoDasEscolhas }
}
