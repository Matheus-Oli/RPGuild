import { useTituloDaCriacao } from '../../../criacao'
import { Crown } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { cn } from '@/lib/utils'
import { ContextoDaFicha, type FichaAberta } from '../../../contexto'
import { aplicarRemendo, type Mudanca } from '../../../remendo'
import { useCriarFicha } from '../../../useCriarFicha'
import type { PropsDoAssistente } from '../../tipos'
import type { DadosFu } from '../dados'
import { REGRA_FU, temRegraDoFu } from '../regrasDaMesa'
import { modoDaMesa } from '../techno/tecnosferas'
import {
  emAndamento,
  estadoInicial,
  montarFicha,
  rascunhoNaTela,
  type EstadoDaCriacao,
} from './estado'
import { passosDe, pendencias, type IdDoPasso, type PropsDoPasso } from './passos'
import {
  PassoAtributos,
  PassoBonds,
  PassoClasses,
  PassoConceito,
  PassoDetalhes,
  PassoEquipamento,
  PassoFeiticos,
} from './PassosDaCriacao'
import { PassoAtlas } from './PassoAtlas'
import { PassoNatural } from './PassoNatural'
import { Resumo } from './Resumo'
import { EscolherTipoDeNpc, NovoNpcSimples, type TipoDeNpcDoFu } from './NovoNpc'

const TELAS: Record<IdDoPasso, (p: PropsDoPasso) => React.ReactNode> = {
  conceito: PassoConceito,
  atributos: PassoAtributos,
  classes: PassoClasses,
  bonds: PassoBonds,
  feiticos: PassoFeiticos,
  natural: PassoNatural,
  atlas: PassoAtlas,
  equipamento: PassoEquipamento,
  detalhes: PassoDetalhes,
  resumo: Resumo,
}

/**
 * O assistente de criação do Fabula Ultima (livro básico, p. 156–175): Traits e nível (com o atalho
 * dos Personagens Clássicos), atributos pelo perfil, classes e Skills, Bonds, feitiços e Arcanos,
 * equipamento com o orçamento e o dinheiro rolado no servidor, nome e retrato, e o resumo com os
 * números do motor. O estado fica só na memória até o "Criar". Os passos de classes, Bonds e
 * feitiços usam os próprios cards da ficha sobre o rascunho. O mestre cria NPC sem as travas.
 */
function AssistenteDoLivro({
  campanha,
  mestre,
  aoFechar,
  aoCriar,
  aoMudarAndamento,
  aoFichaLivre,
}: PropsDoAssistente) {
  const [estado, setEstado] = useState<EstadoDaCriacao>(estadoInicial)
  const [atualId, setAtualId] = useState<IdDoPasso>('conceito')
  const [tentou, setTentou] = useState(false)
  const corpo = useRef<HTMLDivElement>(null)
  const titulo = useTituloDaCriacao(mestre)
  const { criar, criando, erro, erroNoNome } = useCriarFicha(campanha, aoCriar)
  const opcoes = useOpcoesDeRegras(campanha.id, campanha.ruleOptions)

  const mudar = useCallback((m: Partial<EstadoDaCriacao>) => setEstado((e) => ({ ...e, ...m })), [])
  // Os cards mudam o rascunho pelo mesmo remendo da ficha (o zenit que voltar é ignorado: ele sai
  // das compras em `montarFicha`).
  const mudarDados = useCallback(
    (m: Mudanca<DadosFu>) =>
      setEstado((e) => {
        const remendo = typeof m === 'function' ? m(rascunhoNaTela(e, mestre)) : m
        return { ...e, dados: aplicarRemendo(e.dados, remendo) }
      }),
    [mestre],
  )

  const andamento = emAndamento(estado)
  useEffect(() => aoMudarAndamento(andamento), [andamento, aoMudarAndamento])

  const rascunho = useMemo(() => rascunhoNaTela(estado, mestre), [estado, mestre])
  const contexto = useMemo<FichaAberta<DadosFu>>(
    () => ({
      ficha: {
        id: 'criacao',
        campaignId: campanha.id,
        name: estado.nome,
        portraitUrl: null,
        owner: { userId: '', name: '', nick: '', avatarUrl: null },
        isNpc: mestre,
        isReady: false,
        canEdit: true,
        data: {},
        notes: {},
        createdAt: '',
        updatedAt: '',
      },
      dados: rascunho,
      podeEditar: true,
      mudarDados,
      mestre: false,
      mudarComoMestre: () => {},
      mudarNotas: () => {},
      naCriacao: true,
    }),
    [campanha.id, estado.nome, mestre, rascunho, mudarDados],
  )

  const regraDeAcampamento = temRegraDoFu(opcoes, REGRA_FU.campActivities)
  const quirks = temRegraDoFu(opcoes, REGRA_FU.quirks)
  const poderesZero = temRegraDoFu(opcoes, REGRA_FU.zeroPowers)
  const modoDeTecnosferas = modoDaMesa(opcoes.optionalRules)
  const passos = passosDe(
    estado.dados,
    regraDeAcampamento,
    quirks || poderesZero || modoDeTecnosferas !== 'off',
  )
  const indice = Math.max(
    0,
    passos.findIndex((p) => p.id === atualId),
  )
  const atual = passos[indice]
  const props: PropsDoPasso = {
    estado,
    mudar,
    mudarDados,
    rascunho,
    mestre,
    campanhaId: campanha.id,
    raroLiberado: temRegraDoFu(opcoes, REGRA_FU.raroNaCriacao),
    regraDeAcampamento,
    lacosIniciais: temRegraDoFu(opcoes, REGRA_FU.initialBonds),
    quirks,
    poderesZero,
    armasPersonalizadas: temRegraDoFu(opcoes, REGRA_FU.customWeapons),
    modoDeTecnosferas,
  }
  const falta = pendencias(atual.id, props)
  const ultimo = atual.id === 'resumo'

  const irPara = (id: IdDoPasso) => {
    setAtualId(id)
    setTentou(false)
    corpo.current?.scrollTo({ top: 0 })
  }
  const proximo = () => {
    if (falta.length) {
      setTentou(true)
      return
    }
    if (!ultimo) return irPara(passos[indice + 1].id)
    // Tudo conferido de novo antes de criar (um passo anterior pode ter mudado).
    const pendente = passos.find((p) => pendencias(p.id, props).length > 0)
    if (pendente) return irPara(pendente.id)
    const texto = estado.anotacoes.trim()
    void criar(
      estado.nome,
      estado.retrato,
      montarFicha(estado),
      undefined,
      texto ? { text: texto } : undefined,
    )
  }

  const Tela = TELAS[atual.id]

  return (
    <ContextoDaFicha.Provider value={contexto as FichaAberta}>
      <div className="ed-cab cr-cab">
        <div className="nf-tit">
          <h2 id="nf-tit">{titulo}</h2>
          {mestre && (
            <span className="npc-selo">
              <Crown aria-hidden="true" size={13} strokeWidth={2} /> Ficha de NPC
            </span>
          )}
          <span className="fx-pq">Fabula Ultima · nível {estado.dados.level}</span>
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
                onClick={() => irPara(p.id)}
              >
                <span className="cr-passo-n">{i + 1}</span>
                <span className="cr-passo-t">{p.titulo}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div ref={corpo} className="ed-corpo cr-corpo">
        <Tela {...props} />
        {atual.id === 'conceito' && (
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
          onClick={() => irPara(passos[indice - 1].id)}
        >
          VOLTAR
        </Button>
        <Button type="button" size="linha" disabled={criando} onClick={proximo}>
          {ultimo ? (criando ? 'CRIANDO…' : mestre ? 'CRIAR NPC' : 'CRIAR FICHA') : 'PRÓXIMO'}
        </Button>
      </div>
    </ContextoDaFicha.Provider>
  )
}

/** O mestre escolhe antes: NPC simplificado, veículo inimigo ou a ficha completa do livro. */
export function AssistenteDeCriacao(props: PropsDoAssistente) {
  const [tipo, setTipo] = useState<TipoDeNpcDoFu | null>(null)
  if (props.mestre && tipo === null)
    return <EscolherTipoDeNpc aoEscolher={setTipo} aoFechar={props.aoFechar} />
  if (props.mestre && tipo !== 'livro')
    return (
      <NovoNpcSimples
        campanha={props.campanha}
        veiculo={tipo === 'veiculo'}
        aoFechar={props.aoFechar}
        aoCriar={props.aoCriar}
        aoVoltar={() => setTipo(null)}
      />
    )
  return <AssistenteDoLivro {...props} />
}
