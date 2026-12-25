import { useTituloDaCriacao } from '../../../criacao'
import { Crown } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { origemDoSlug, type Ref, type RegistroDoConteudo } from '@/lib/api/conteudo'
import { cn } from '@/lib/utils'
import { useCriarFicha } from '../../../useCriarFicha'
import type { PropsDoAssistente } from '../../tipos'
import { useCriadosPeloMestre } from '../criadosPeloMestre'
import { numerosDaFicha } from '../motor'
import { slugsDaLinha } from '../motor/catalogo'
import { useCatalogoDaFicha } from '../useCatalogoDaFicha'
import { doMapa, useObter, useRegistros, useRegistrosDoTipo } from './catalogo'
import { escolhasAtivas, type RegistrosDasEscolhas } from './escolhas'
import {
  emAndamento,
  estadoInicial,
  NIVEL_MAXIMO,
  type EstadoDaCriacao,
  type NivelAlvoNaNavegacao,
} from './estado'
import { montarFicha, opcoesDeEquipamento, type RegistrosDaCriacao } from './montar'
import { PassoAntecedente } from './PassoAntecedente'
import { PassoAtributos } from './PassoAtributos'
import { PassoClasse } from './PassoClasse'
import { PassoDetalhes } from './PassoDetalhes'
import { PassoEquipamento } from './PassoEquipamento'
import { PassoEspecie } from './PassoEspecie'
import { PassoMagias } from './PassoMagias'
import { PASSOS, pendencias, type IdDoPasso, type PropsDoPasso } from './passos'
import { Resumo } from './Resumo'

const TELAS: Record<IdDoPasso, (p: PropsDoPasso) => React.ReactNode> = {
  classe: PassoClasse,
  antecedente: PassoAntecedente,
  especie: PassoEspecie,
  atributos: PassoAtributos,
  equipamento: PassoEquipamento,
  magias: PassoMagias,
  detalhes: PassoDetalhes,
  resumo: Resumo,
}

/** Sem origem, a de cada slug (os criados pelo mestre têm o próprio). */
const refs = <T extends string>(tipo: T, slugs: string[], origin?: Ref['origin']): Ref[] =>
  [...new Set(slugs)].map((slug) => ({ type: tipo, slug, origin: origin ?? origemDoSlug(slug) }))

const registrosDe = <T extends RegistroDoConteudo>(
  lista: Ref[],
  mapa: ReadonlyMap<string, RegistroDoConteudo | null> | undefined,
) => lista.flatMap((r) => doMapa(mapa, r) ?? []) as T[]

/** "Nível inicial" no começo do assistente, no mesmo stepper da ficha livre. */
function NivelInicial({ nivel, mudar }: { nivel: number; mudar: (n: number) => void }) {
  return (
    <div className="ed-nivel">
      <div>
        <span className="lb">Nível inicial</span>
        <small>
          {nivel === 1
            ? 'O nível com que o personagem começa.'
            : `O personagem é criado no nível 1 e, em seguida, o "Subir de nível" abre para cada nível até o ${nivel}.`}
        </small>
      </div>
      <div className="hp-step">
        <button
          type="button"
          aria-label="Descer um nível"
          disabled={nivel <= 1}
          onClick={() => mudar(nivel - 1)}
        >
          −
        </button>
        <span className="ed-nv num" aria-live="polite">
          {nivel}
        </span>
        <button
          type="button"
          aria-label="Subir um nível"
          disabled={nivel >= NIVEL_MAXIMO}
          onClick={() => mudar(nivel + 1)}
        >
          +
        </button>
      </div>
    </div>
  )
}

/**
 * O assistente de criação de ficha do D&D 2024 (seção 12.1), que monta o nível 1: classe,
 * antecedente, espécie, atributos, equipamento, magias (se conjura) e detalhes, com o resumo dos
 * números do motor no fim. Lê tudo do catálogo; o estado fica só na memória até o "Criar". Com o
 * nível inicial acima de 1, a ficha abre já com o "Subir de nível" (`BotoesDeNivel`), nível a nível.
 */
export function AssistenteDeCriacao({
  campanha,
  mestre,
  aoFechar,
  aoCriar,
  aoMudarAndamento,
  aoFichaLivre,
}: PropsDoAssistente) {
  const [escolhido, setEstado] = useState<EstadoDaCriacao>(estadoInicial)
  const [indice, setIndice] = useState(0)
  const [tentou, setTentou] = useState(false)
  const corpo = useRef<HTMLDivElement>(null)
  const obter = useObter()
  const titulo = useTituloDaCriacao(mestre)
  const { criar, criando, erro, erroNoNome } = useCriarFicha(campanha, aoCriar)

  // As regras da mesa: sem a rolagem 4d6, quem estava nela vale como arranjo padrão (com aviso no passo).
  const opcoes = useOpcoesDeRegras(campanha.id, campanha.ruleOptions)
  const estado = useMemo<EstadoDaCriacao>(
    () =>
      !opcoes.allowRolledAbilities && escolhido.metodo === 'rolled'
        ? { ...escolhido, metodo: 'standard', rolagemDesligada: true }
        : escolhido,
    [escolhido, opcoes.allowRolledAbilities],
  )

  const mudar = useCallback((m: Partial<EstadoDaCriacao>) => setEstado((e) => ({ ...e, ...m })), [])
  const mudarEscolha = useCallback(
    (chave: string, valores: string[]) =>
      setEstado((e) => ({ ...e, escolhas: { ...e.escolhas, [chave]: valores } })),
    [],
  )

  const andamento = emAndamento(estado)
  useEffect(() => aoMudarAndamento(andamento), [andamento, aoMudarAndamento])

  // ---- Catálogo ----
  const classes = useRegistrosDoTipo('class')
  const antecedentes = useRegistrosDoTipo('background')
  const especies = useRegistrosDoTipo('species')
  const idiomas = useRegistrosDoTipo('language')
  const tendencias = useRegistrosDoTipo('alignment')

  const doMestre = useCriadosPeloMestre(campanha.id)

  const classe =
    [...(classes.registros ?? []), ...(doMestre?.class ?? [])].find(
      (c) => c.slug === estado.classe,
    ) ?? null
  const antecedente =
    [...(antecedentes.registros ?? []), ...(doMestre?.background ?? [])].find(
      (b) => b.slug === estado.antecedente,
    ) ?? null
  const especie =
    [...(especies.registros ?? []), ...(doMestre?.species ?? [])].find(
      (s) => s.slug === estado.especie?.slug && s.origin === estado.especie.origin,
    ) ?? null

  const refsDoNivel1 = useMemo(
    () =>
      classe
        ? refs(
            'feature',
            slugsDaLinha(classe.data.progression.find((p) => p.level === 1) ?? { features: [] }),
            classe.origin,
          )
        : [],
    [classe],
  )
  const nivel1 = useRegistros(refsDoNivel1)
  const refsDasSubespecies = useMemo(
    () => (especie ? refs('subspecies', especie.data.subspecies ?? [], especie.origin) : []),
    [especie],
  )
  const subs = useRegistros(refsDasSubespecies)
  const subespecies = registrosDe<RegistroDoConteudo<'subspecies'>>(refsDasSubespecies, subs.mapa)
  const subespecie = subespecies.find((s) => s.slug === estado.subespecie) ?? null
  const caracteristicas = registrosDe<RegistroDoConteudo<'feature'>>(refsDoNivel1, nivel1.mapa)

  // Talentos: o de origem do antecedente e os escolhidos (Estilo de Luta, Versátil).
  const semTalentos: RegistrosDasEscolhas = {
    classe,
    caracteristicas,
    antecedente,
    especie,
    subespecie,
    talentos: new Map(),
    talentosDoMestre: doMestre?.feat,
  }
  const slugsDosTalentos = [
    ...(antecedente?.data.feat ? [antecedente.data.feat.slug] : []),
    ...escolhasAtivas(estado, semTalentos)
      .filter((a) => a.escolha.kind === 'feat')
      .flatMap((a) => estado.escolhas[a.chave] ?? []),
  ]
  const refsDosTalentos = refs('feat', slugsDosTalentos)
  const talentosCarregados = useRegistros(refsDosTalentos)
  const talentos = new Map(
    registrosDe<RegistroDoConteudo<'feat'>>(refsDosTalentos, talentosCarregados.mapa).map((t) => [
      t.slug,
      t,
    ]),
  )

  const regsDasEscolhas: RegistrosDasEscolhas = { ...semTalentos, talentos }
  const ativas = escolhasAtivas(estado, regsDasEscolhas)

  // O que a ficha montada usa: os itens das opções de equipamento (e o que há nos pacotes), o
  // grimório e as magias escolhidas.
  const slugsDosItens = [classe, antecedente].flatMap((r) =>
    opcoesDeEquipamento(r).flatMap((o) =>
      o.items.flatMap((i) =>
        'slug' in i ? [i.slug] : 'choiceOf' in i && Array.isArray(i.choiceOf) ? i.choiceOf : [],
      ),
    ),
  )
  const chaveDosItens = [...slugsDosItens, 'grimorio'].join('|')
  const refsDosItens = refs('equipment', chaveDosItens.split('|'))
  const itens = useRegistros(refsDosItens)
  const slugsDosPacotes = refsDosItens
    .flatMap((r) => doMapa<'equipment'>(itens.mapa, r) ?? [])
    .flatMap((r) =>
      r.data.kind === 'pack' ? (r.data.contents as { slug: string }[]).map((x) => x.slug) : [],
    )
  const chaveDosPacotes = slugsDosPacotes.join('|')
  useRegistros(chaveDosPacotes ? refs('equipment', chaveDosPacotes.split('|')) : [])
  const chaveDasMagias = ativas
    .filter((a) => a.escolha.kind === 'spell')
    .flatMap((a) => estado.escolhas[a.chave] ?? [])
    .join('|')
  useRegistros(chaveDasMagias ? refs('spell', chaveDasMagias.split('|')) : [])

  const regs: RegistrosDaCriacao = { ...regsDasEscolhas, obter }
  // Montada a cada render: `obter` lê o cache que as cargas acima preenchem.
  const ficha = montarFicha(estado, ativas, regs)
  const catalogo = useCatalogoDaFicha(ficha)
  const numeros = catalogo ? numerosDaFicha(ficha, catalogo) : undefined

  // ---- Passos ----
  const conjura = ativas.some((a) => a.passo === 'magias')
  const passos = PASSOS.filter((p) => p.id !== 'magias' || conjura)
  const atual = passos[Math.min(indice, passos.length - 1)]
  const props: PropsDoPasso = {
    estado,
    mudar,
    mudarEscolha,
    regs,
    ativas,
    numeros,
    ficha,
    campanhaId: campanha.id,
    mestre,
    doMestre,
    opcoes,
    listas: {
      classes: classes.registros,
      antecedentes: antecedentes.registros,
      especies: especies.registros,
      subespecies,
      idiomas: idiomas.registros,
      tendencias: tendencias.registros,
    },
  }
  const falta = pendencias(atual.id, props)
  const ultimo = atual.id === 'resumo'
  const erroDoCatalogo = classes.erro || antecedentes.erro || especies.erro

  const irPara = (i: number) => {
    setIndice(i)
    setTentou(false)
    corpo.current?.scrollTo({ top: 0 })
  }
  const proximo = () => {
    if (falta.length) {
      setTentou(true)
      return
    }
    if (!ultimo) return irPara(indice + 1)
    // Tudo conferido de novo antes de criar (um passo anterior pode ter mudado).
    const pendente = passos.findIndex((p) => pendencias(p.id, props).length > 0)
    if (pendente >= 0 && passos[pendente].id !== 'resumo') return irPara(pendente)
    const pv = numeros?.pvMaximo.valor ?? 1
    const alvo: NivelAlvoNaNavegacao | undefined =
      estado.nivelInicial > 1 ? { subirAteNivel: estado.nivelInicial } : undefined
    void criar(estado.nome, estado.retrato, { ...ficha, hp: { current: pv, temp: 0 } }, alvo)
  }

  const Tela = TELAS[atual.id]

  return (
    <>
      <div className="ed-cab cr-cab">
        <div className="nf-tit">
          <h2 id="nf-tit">{titulo}</h2>
          {mestre && (
            <span className="npc-selo">
              <Crown aria-hidden="true" size={13} strokeWidth={2} /> Ficha de NPC
            </span>
          )}
          <span className="fx-pq">D&D 2024 · nível {estado.nivelInicial}</span>
        </div>
        <FecharModal onClick={aoFechar} className="static" />
      </div>
      <nav className="cr-passos" aria-label="Passos da criação">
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
        {erroDoCatalogo && (
          <AvisoDoFormulario tipo="erro">
            Não foi possível carregar o catálogo do D&D. Tente de novo em instantes.
          </AvisoDoFormulario>
        )}
        {atual.id === 'classe' && (
          <NivelInicial nivel={estado.nivelInicial} mudar={(n) => mudar({ nivelInicial: n })} />
        )}
        <Tela {...props} />
        {atual.id === 'classe' && (
          <p className="cr-nota">
            Prefere preencher tudo à mão, sem o livro?{' '}
            <button type="button" className="bj-link cr-livre" onClick={aoFichaLivre}>
              Criar ficha livre
            </button>
          </p>
        )}
      </div>
      <div className="ed-pe cr-pe">
        <div className="cr-falta" aria-live="polite">
          {tentou && falta.length > 0 && (
            <span className="text-vinho">Falta: {falta.join(' · ')}</span>
          )}
          {erroNoNome && <span className="text-vinho">{erroNoNome}</span>}
          {erro && <span className="text-vinho">{erro}</span>}
        </div>
        <Button
          type="button"
          size="linha"
          disabled={indice === 0}
          onClick={() => irPara(indice - 1)}
        >
          VOLTAR
        </Button>
        <Button type="button" size="linha" disabled={criando} onClick={proximo}>
          {ultimo ? (criando ? 'CRIANDO…' : mestre ? 'CRIAR NPC' : 'CRIAR FICHA') : 'PRÓXIMO'}
        </Button>
      </div>
    </>
  )
}
