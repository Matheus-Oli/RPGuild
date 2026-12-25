import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import {
  origemDoSlug,
  useRegistroDoConteudo,
  type Ref,
  type RegistroDoConteudo,
} from '@/lib/api/conteudo'
import { cn } from '@/lib/utils'
import { doMapa, SISTEMA, useObter, useRegistros, useRegistrosDoTipo } from '../criacao/catalogo'
import type { EscolhaAtiva } from '../criacao/escolhas'
import type { ExtrasDasOpcoes } from '../criacao/opcoes'
import { PERICIAS } from '../dados'
import { lerRef, numerosDaFicha, preRequisitoNaoCumprido, type Numeros } from '../motor'
import { slugsDaLinha } from '../motor/catalogo'
import { useCriadosPeloMestre } from '../criadosPeloMestre'
import { subclasseServeNa } from '../homebrew'
import { useCatalogoDaFicha } from '../useCatalogoDaFicha'
import { useCatalogo, useDnd, useNumeros } from '../useDnd'
import {
  caracteristicasAte,
  doGrimorio,
  escolhasDoNivel,
  maiorNivelDeMagia,
  type RegistrosDoNivel,
} from './escolhas'
import { emAndamento, estadoInicial, type EstadoDoNivel } from './estado'
import { aplicarNivel, magiasDaSubclasse } from './montar'
import {
  PassoCaracteristicasDoNivel,
  PassoClasseDoNivel,
  PassoMagiasDoNivel,
  PassoPvDoNivel,
  PassoTalentosDoNivel,
} from './PassosDoNivel'
import {
  PASSOS_DO_NIVEL,
  pendenciasDoNivel,
  type IdDoPassoDoNivel,
  type PropsDoPassoDoNivel,
} from './passos'
import { ResumoDoNivel } from './ResumoDoNivel'

const TELAS: Record<IdDoPassoDoNivel, (p: PropsDoPassoDoNivel) => React.ReactNode> = {
  classe: PassoClasseDoNivel,
  pv: PassoPvDoNivel,
  caracteristicas: PassoCaracteristicasDoNivel,
  talentos: PassoTalentosDoNivel,
  magias: PassoMagiasDoNivel,
  resumo: ResumoDoNivel,
}

const REF_DO_AVANCO: Ref = { type: 'table', slug: 'avanco-de-personagem', origin: '2024' }

/** O criado pelo mestre tem origem própria pelo slug, mesmo numa classe do livro (a subclasse dele). */
const refs = (tipo: string, slugs: string[], origin: Ref['origin'] = '2024'): Ref[] =>
  [...new Set(slugs)].map((slug) => {
    const doSlug = origemDoSlug(slug)
    return { type: tipo, slug, origin: doSlug === 'homebrew' ? doSlug : origin }
  })

const registrosDe = <T extends RegistroDoConteudo>(
  lista: Ref[],
  mapa: ReadonlyMap<string, RegistroDoConteudo | null> | undefined,
) => lista.flatMap((r) => doMapa(mapa, r) ?? []) as T[]

const mesma = (a: Ref | undefined | null, b: { slug: string; origin: string } | null) =>
  !!a && !!b && a.slug === b.slug && a.origin === b.origin

export interface PropsDoAssistenteDeNivel {
  /** Na sequência depois da criação: o nível que este passo ganha e o nível alvo. */
  progresso?: { nivel: number; alvo: number }
  aoFechar: () => void
  aoConfirmar: () => void
  aoMudarAndamento: (emAndamento: boolean) => void
}

/**
 * O "Subir de nível" (12.2): um nível por vez, numa classe atual ou numa nova (multiclasse).
 * Só grava ao confirmar o resumo; o que o nível acrescenta vai para `levelUps` (o "Desfazer").
 */
export function AssistenteDeNivel({
  progresso,
  aoFechar,
  aoConfirmar,
  aoMudarAndamento,
}: PropsDoAssistenteDeNivel) {
  const { dados: d, mudarDados, ficha } = useDnd()
  const antes = useNumeros()
  const catAntes = useCatalogo()
  const obter = useObter()
  const corpo = useRef<HTMLDivElement>(null)
  const [indice, setIndice] = useState(0)
  const [tentou, setTentou] = useState(false)
  const [escolhido, setEstado] = useState<EstadoDoNivel>(() =>
    estadoInicial(d.identity.classes.length === 1 ? (d.identity.classes[0].ref ?? null) : null),
  )
  // As regras da mesa: sem o PV rolado, quem escolheu rolar vale como valor fixo.
  const opcoes = useOpcoesDeRegras(ficha.campaignId)
  const estado = useMemo<EstadoDoNivel>(
    () =>
      !opcoes.allowRolledHp && escolhido.pv === 'rolado'
        ? { ...escolhido, pv: 'fixo', rolado: null }
        : escolhido,
    [escolhido, opcoes.allowRolledHp],
  )
  const mudar = useCallback((m: Partial<EstadoDoNivel>) => setEstado((e) => ({ ...e, ...m })), [])
  const mudarEscolha = useCallback(
    (chave: string, valores: string[]) =>
      setEstado((e) => ({ ...e, escolhas: { ...e.escolhas, [chave]: valores } })),
    [],
  )
  const andamento = emAndamento(estado)
  useEffect(() => aoMudarAndamento(andamento), [andamento, aoMudarAndamento])

  // ---- Catálogo ----
  const doMestre = useCriadosPeloMestre(ficha.campaignId)
  const classes = useRegistrosDoTipo('class')
  // As do livro, as do mestre e a cópia que a ficha já usa (o mestre pode ter mudado a dele).
  const asDaFicha = d.identity.classes.flatMap((c) =>
    c.ref?.origin === 'homebrew' ? (obter('class', c.ref.slug, c.ref.origin) ?? []) : [],
  )
  const todasAsClasses = classes.registros && [
    ...classes.registros,
    ...asDaFicha,
    ...(doMestre?.class ?? []).filter((c) => !asDaFicha.some((x) => x.data.key === c.data.key)),
  ]
  const classe = todasAsClasses?.find((c) => mesma(estado.classe, c)) ?? null
  const atual = d.identity.classes.find((c) => mesma(c.ref, classe)) ?? null
  const nivel = (atual?.level ?? 0) + 1
  const novaClasse = !!classe && !atual
  const nivelDaSubclasse = classe?.data.subclassLevel ?? 3

  // As listas de refs mudam a cada render; o lote usa a chave (os slugs ordenados).
  const refsDasSubclasses = [
    ...(classe ? refs('subclass', classe.data.subclasses ?? [], classe.origin) : []),
    ...(atual?.subclassRef ? [atual.subclassRef] : []),
  ]
  const subs = useRegistros(refsDasSubclasses)
  const doLivro = registrosDe<RegistroDoConteudo<'subclass'>>(
    refsDasSubclasses.filter((r) => !mesma(atual?.subclassRef, r)),
    subs.mapa,
  )
  const subclassesDoMestre = classe
    ? (doMestre?.subclass ?? []).filter((s) => subclasseServeNa(s, classe))
    : []
  const subclasses = [...doLivro, ...subclassesDoMestre]
  // A classe própria pode não ter subclasse ainda: aí ela pede no primeiro nível em que houver.
  const pedeSubclasse =
    !!classe &&
    !atual?.subclassRef &&
    (classe.origin === 'homebrew'
      ? nivel >= nivelDaSubclasse && subclasses.length > 0
      : nivel === nivelDaSubclasse)
  const subclasse = atual?.subclassRef
    ? doMapa<'subclass'>(subs.mapa, atual.subclassRef)
    : (subclasses.find((s) => s.slug === estado.subclasse) ?? null)

  const chaveDasCaracteristicas = [
    ...(classe?.data.progression ?? []).filter((p) => p.level <= nivel).flatMap(slugsDaLinha),
    ...(subclasse?.data.progression ?? [])
      .filter((p) => p.level <= nivel)
      .flatMap((p) => p.features),
  ].join('|')
  const refsDasCaracteristicas = chaveDasCaracteristicas
    ? refs('feature', chaveDasCaracteristicas.split('|'), classe?.origin)
    : []
  const feats = useRegistros(refsDasCaracteristicas)
  const porSlug = new Map(
    registrosDe<RegistroDoConteudo<'feature'>>(refsDasCaracteristicas, feats.mapa).map((f) => [
      f.slug,
      f,
    ]),
  )

  const base: RegistrosDoNivel = {
    classe,
    caracteristicas: [...porSlug.values()],
    antecedente: null,
    especie: null,
    subespecie: null,
    talentos: new Map(),
    talentosDoMestre: doMestre?.feat,
    nivel,
    novaClasse,
    subclasse,
    porSlug,
    obter,
  }
  // Talentos: os escolhidos neste nível (as escolhas deles entram depois de carregar).
  const slugsDosTalentos = escolhasDoNivel(d, estado, base)
    .filter((a) => a.escolha.kind === 'feat')
    .flatMap((a) => estado.escolhas[a.chave] ?? [])
  const refsDosTalentos = refs('feat', slugsDosTalentos)
  const talentosCarregados = useRegistros(refsDosTalentos)
  const talentos = new Map(
    registrosDe<RegistroDoConteudo<'feat'>>(refsDosTalentos, talentosCarregados.mapa).map((t) => [
      t.slug,
      t,
    ]),
  )
  const regs: RegistrosDoNivel = { ...base, talentos }
  const ativas = escolhasDoNivel(d, estado, regs)

  // As magias que a ficha montada usa: as escolhidas, as da subclasse e o grimório.
  const chaveDasMagias = [
    ...ativas
      .filter((a) => a.escolha.kind === 'spell')
      .flatMap((a) => estado.escolhas[a.chave] ?? []),
    ...magiasDaSubclasse(regs, !!estado.subclasse).map((x) => x.slug),
    ...d.spellcasting.spellbook.map((r) => r.slug),
  ].join('|')
  useRegistros(chaveDasMagias ? refs('spell', chaveDasMagias.split('|')) : [])
  const avanco = useRegistroDoConteudo(SISTEMA, REF_DO_AVANCO)
  const nivelTotalNovo = d.identity.classes.reduce((t, c) => t + c.level, 0) + 1
  const xpDoNivel = (
    avanco.data?.data as { rows?: { level: number; xp: number }[] } | undefined
  )?.rows?.find((r) => r.level === nivelTotalNovo)?.xp

  // A ficha com o nível novo (montada a cada render: `obter` lê o cache que as cargas preenchem).
  const montado = aplicarNivel(d, estado, ativas, regs)
  const fichaDepois = montado?.dados ?? null
  const catDepois = useCatalogoDaFicha(fichaDepois ?? undefined)
  const depois: Numeros | undefined =
    fichaDepois && catDepois ? numerosDaFicha(fichaDepois, catDepois) : undefined

  // ---- O que cada escolha não oferece de novo e os avisos ----
  const magiasNaFicha = d.spellcasting.spells.flatMap((m) => (m.ref ? [m.ref.slug] : []))
  const grimorio = d.spellcasting.spellbook.map((r) => r.slug)
  const talentosQueNaoRepetem = d.feats
    .filter((f) => !lerRef(catAntes, f.ref, 'feat').registro?.data.repeatable)
    .map((f) => f.ref.slug)
  const especialista = PERICIAS.filter((x) => antes.pericias[x].treino === 'expert')
  const excluir = (a: EscolhaAtiva): string[] => {
    const ja = d.choices[a.chave] ?? []
    if (a.escolha.kind === 'spell') return doGrimorio(a.escolha) ? grimorio : magiasNaFicha
    if (a.escolha.kind === 'feat') return [...ja, ...talentosQueNaoRepetem]
    if (a.escolha.kind === 'expertise') return [...ja, ...especialista]
    return ja
  }
  const nAviso: Numeros = { ...antes, nivel: nivelTotalNovo }
  const escolhidos = new Set([
    ...Object.values(d.choices).flat(),
    ...Object.values(estado.escolhas).flat(),
    ...caracteristicasAte(regs, nivel).map((x) => x.caracteristica.slug),
  ])
  const avisoDaOpcao = (f: RegistroDoConteudo<'feature'>) => {
    const pre = f.data.prerequisites as
      { classLevel?: { level: number }; feature?: string; cantrip?: { class: string } } | undefined
    if (!pre) return null
    const faltam: string[] = []
    if (pre.classLevel && pre.classLevel.level > nivel)
      faltam.push(`${classe?.name ?? 'classe'} nível ${pre.classLevel.level}`)
    if (pre.feature && !escolhidos.has(pre.feature))
      faltam.push(obter('feature', pre.feature, f.origin)?.name ?? pre.feature)
    if (
      pre.cantrip &&
      !d.spellcasting.spells.some((m) => m.level === 0 && m.source === pre.cantrip?.class)
    )
      faltam.push(`um truque de ${classe?.name ?? 'classe'}`)
    return faltam.length ? `pré-requisito não cumprido: ${faltam.join(', ')}` : null
  }
  const extras = (a: EscolhaAtiva): ExtrasDasOpcoes => ({
    nivelMaximoDeMagia:
      a.escolha.kind === 'spell' && !a.doTalento
        ? Math.max(1, maiorNivelDeMagia(classe, nivel))
        : undefined,
    nivelDaClasse: nivel,
    aviso: (r) =>
      r.type === 'feat'
        ? preRequisitoNaoCumprido(
            r as RegistroDoConteudo<'feat'>,
            fichaDepois ?? d,
            nAviso,
            catDepois ?? catAntes,
          )
        : r.type === 'feature'
          ? avisoDaOpcao(r as RegistroDoConteudo<'feature'>)
          : null,
  })

  // ---- Passos ----
  const props: PropsDoPassoDoNivel = {
    d,
    estado,
    mudar,
    mudarEscolha,
    regs,
    ativas,
    antes,
    depois,
    fichaDepois,
    classes: todasAsClasses,
    subclasses,
    excluir,
    extras,
    campanhaId: ficha.campaignId,
    opcoes,
    xpDoNivel,
    pedeSubclasse,
  }
  const temMagias =
    ativas.some((a) => a.passo === 'magias') ||
    magiasDaSubclasse(regs, !!estado.subclasse).length > 0
  const passos = PASSOS_DO_NIVEL.filter(
    (p) =>
      (p.id !== 'talentos' || ativas.some((a) => a.passo === 'talentos')) &&
      (p.id !== 'magias' || temMagias),
  )
  const atualDoPasso = passos[Math.min(indice, passos.length - 1)]
  const falta = pendenciasDoNivel(atualDoPasso.id, props)
  const ultimo = atualDoPasso.id === 'resumo'

  const irPara = (i: number) => {
    setIndice(i)
    setTentou(false)
    corpo.current?.scrollTo({ top: 0 })
  }
  const confirmar = () => {
    if (!depois) return
    const ganho = depois.pvMaximo.valor - antes.pvMaximo.valor
    mudarDados((agora) => {
      const m = aplicarNivel(agora, estado, ativas, regs)
      if (!m) return {}
      return {
        identity: { classes: m.dados.identity.classes },
        choices: Object.fromEntries(
          Object.keys(m.registro.choicesBefore).map((k) => [k, m.dados.choices[k]]),
        ),
        feats: m.dados.feats,
        homebrew: m.dados.homebrew,
        abilityIncreases: m.dados.abilityIncreases,
        spellcasting: {
          spells: m.dados.spellcasting.spells,
          spellbook: m.dados.spellcasting.spellbook,
        },
        levelUps: m.dados.levelUps,
        hp: { current: Math.max(0, agora.hp.current + ganho) },
      }
    })
    aoConfirmar()
  }
  const proximo = () => {
    if (falta.length) {
      setTentou(true)
      return
    }
    if (!ultimo) return irPara(indice + 1)
    const pendente = passos.findIndex((p) => pendenciasDoNivel(p.id, props).length > 0)
    if (pendente >= 0 && passos[pendente].id !== 'resumo') return irPara(pendente)
    confirmar()
  }

  const Tela = TELAS[atualDoPasso.id]
  const total = nivelTotalNovo - 1

  return (
    <>
      <div className="ed-cab cr-cab">
        <div className="nf-tit">
          <h2 id="nv-tit">Subir de nível</h2>
          {progresso && (
            <span className="npc-selo" aria-live="polite">
              Nível {progresso.nivel} de {progresso.alvo}
            </span>
          )}
          <span className="fx-pq">
            nível {total} → {nivelTotalNovo}
            {classe ? ` · ${classe.name} ${nivel}` : ''}
          </span>
        </div>
        <FecharModal onClick={aoFechar} className="static" />
      </div>
      <nav className="cr-passos" aria-label="Passos do subir de nível">
        <ol>
          {passos.map((p, i) => (
            <li key={p.id}>
              <button
                type="button"
                className={cn('cr-passo-bt', i === indice && 'atual', i < indice && 'feito')}
                aria-current={i === indice ? 'step' : undefined}
                disabled={i >= indice}
                onClick={() => irPara(i)}
              >
                <span className="cr-passo-n">{i + 1}</span>
                <span className="cr-passo-t">{p.titulo}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div ref={corpo} className="ed-corpo cr-corpo">
        {classes.erro && (
          <AvisoDoFormulario tipo="erro">
            Não foi possível carregar o catálogo do D&D. Tente de novo em instantes.
          </AvisoDoFormulario>
        )}
        <Tela {...props} />
      </div>
      <div className="ed-pe cr-pe">
        <div className="cr-falta" aria-live="polite">
          {tentou && falta.length > 0 && (
            <span className="text-vinho">Falta: {falta.join(' · ')}</span>
          )}
        </div>
        <Button
          type="button"
          size="linha"
          disabled={indice === 0}
          onClick={() => irPara(indice - 1)}
        >
          VOLTAR
        </Button>
        <Button type="button" size="linha" onClick={proximo}>
          {ultimo ? 'CONFIRMAR' : 'PRÓXIMO'}
        </Button>
      </div>
    </>
  )
}
