import { useTituloDaCriacao } from '../../../criacao'
import { Crown } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { useOpcoesDeRegras } from '@/lib/api/campanhas'
import { cn } from '@/lib/utils'
import { useCriarFicha } from '../../../useCriarFicha'
import { REGRA_HOMEBREW } from '@/features/campanhas/pagina/homebrew'
import type { PropsDoAssistente } from '../../tipos'
import { useHomebrewDaCampanha } from '../../../homebrew'
import { ocupacaoDaCriacao, sugestaoDaCriacao } from '../homebrew'
import { epocaDa, financas, valorDaPericia } from '../regras'
import { formaDeGerar, REGRA, temRegra } from '../regrasDaMesa'
import {
  caracteristicasFinais,
  emAndamento,
  estadoInicial,
  MAXIMO_COM_LIMITE,
  MAXIMO_DA_PERICIA,
  montarFicha,
  semPontosOrfaos,
  type EstadoDaCriacao,
} from './estado'
import { PassoCaracteristicas, PassoIdade } from './PassoCaracteristicas'
import { PassoAntecedentes, PassoDetalhes, PassoEquipamento } from './PassoHistoria'
import { PassoOcupacao } from './PassoOcupacao'
import { PassoInteresse, PassoPontosDaOcupacao } from './PassoPericias'
import { PASSOS, pendencias, type IdDoPasso, type PropsDoPasso } from './passos'
import { EscolherTipoDeNpc, NovaCriatura } from './NovoNpc'
import { Resumo } from './Resumo'

const TELAS: Record<IdDoPasso, (p: PropsDoPasso) => React.ReactNode> = {
  caracteristicas: PassoCaracteristicas,
  idade: PassoIdade,
  ocupacao: PassoOcupacao,
  pontosDaOcupacao: PassoPontosDaOcupacao,
  interesse: PassoInteresse,
  antecedentes: PassoAntecedentes,
  equipamento: PassoEquipamento,
  detalhes: PassoDetalhes,
  resumo: Resumo,
}

/**
 * O assistente de criação de investigador do Call of Cthulhu (capítulo 3 do livro): características
 * roladas no servidor, idade com os ajustes, ocupação e as perícias dela, pontos da ocupação e de
 * interesse pessoal, antecedentes, dinheiro e pertences, nome e retrato, e o resumo. As contas saem
 * do motor (`regras.ts`); o estado fica só na memória até o "Criar". O mestre cria NPC com a
 * ocupação livre e sem travas de pontos sobrando ou de faixa de Crédito.
 */
export function AssistenteDeCriacao({
  campanha,
  mestre,
  aoFechar,
  aoCriar,
  aoMudarAndamento,
  aoFichaLivre,
}: PropsDoAssistente) {
  const [escolhas, setEstado] = useState<EstadoDaCriacao>(estadoInicial)
  const [indice, setIndice] = useState(0)
  const [tentou, setTentou] = useState(false)
  const [tipoDeNpc, setTipoDeNpc] = useState<'investigator' | 'creature' | null>(null)
  const corpo = useRef<HTMLDivElement>(null)
  const titulo = useTituloDaCriacao(mestre)
  const { criar, criando, erro, erroNoNome } = useCriarFicha(campanha, aoCriar)
  const opcoes = useOpcoesDeRegras(campanha.id, campanha.ruleOptions)
  const epoca = epocaDa(opcoes.era)
  const ocupacoesDoMestre = useHomebrewDaCampanha(campanha.id, 'occupation')
  const periciasDoMestre = useHomebrewDaCampanha(campanha.id, 'skill')
  const estado = {
    ...escolhas,
    periciasDaCampanha: [
      ...periciasDoMestre.map(sugestaoDaCriacao),
      ...(escolhas.ocupacaoDaCampanha?.pericias ?? []),
    ],
  }

  // Toda mudança tira os pontos de perícias que saíram da ocupação (troca de vaga ou de ocupação).
  const mudar = useCallback(
    (m: Partial<EstadoDaCriacao>) =>
      setEstado((e) => {
        const novo = { ...e, ...m }
        return 'vagas' in m || 'ocupacao' in m
          ? { ...novo, pontosDaOcupacao: semPontosOrfaos(novo) }
          : novo
      }),
    [],
  )

  const andamento = emAndamento(estado)
  useEffect(() => aoMudarAndamento(andamento), [andamento, aoMudarAndamento])

  const finais = caracteristicasFinais(estado)?.valores ?? null
  const rascunho = montarFicha(estado, {
    epoca,
    financas: { cash: '', assets: '', spendingLevel: '' },
  })
  const f = financas(valorDaPericia(rascunho, 'creditRating'), epoca)
  const ficha = {
    ...rascunho,
    finances: { cash: f.dinheiro, assets: f.patrimonio, spendingLevel: f.gastos },
  }

  const atual = PASSOS[indice]
  const props: PropsDoPasso = {
    estado,
    mudar,
    ficha,
    finais,
    epoca,
    mestre,
    campanhaId: campanha.id,
    ocupacoesDaCampanha: opcoes.optionalRules.includes(REGRA_HOMEBREW)
      ? ocupacoesDoMestre.map((c) => ({ ocupacao: ocupacaoDaCriacao(c), escondida: !c.visible }))
      : null,
    maximoDaPericia: temRegra(opcoes, REGRA.limiteDePericia)
      ? MAXIMO_COM_LIMITE
      : MAXIMO_DA_PERICIA,
    forma: formaDeGerar(opcoes),
  }
  const falta = pendencias(atual.id, props)
  const ultimo = atual.id === 'resumo'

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
    const pendente = PASSOS.findIndex((p) => pendencias(p.id, props).length > 0)
    if (pendente >= 0 && PASSOS[pendente].id !== 'resumo') return irPara(pendente)
    void criar(estado.nome, estado.retrato, ficha)
  }

  const Tela = TELAS[atual.id]

  // O mestre escolhe antes: investigador completo (este assistente) ou a ficha simplificada.
  if (mestre && tipoDeNpc === null)
    return <EscolherTipoDeNpc aoEscolher={setTipoDeNpc} aoFechar={aoFechar} />
  if (mestre && tipoDeNpc === 'creature')
    return (
      <NovaCriatura
        campanha={campanha}
        aoFechar={aoFechar}
        aoCriar={aoCriar}
        aoVoltar={() => setTipoDeNpc(null)}
      />
    )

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
          <span className="fx-pq">
            Call of Cthulhu · {epoca === 'modern' ? 'era moderna' : 'anos 1920'}
          </span>
        </div>
        <FecharModal onClick={aoFechar} className="static" />
      </div>
      <nav className="cr-passos" aria-label="Passos da criação">
        <ol>
          {PASSOS.map((p, i) => (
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
        <Tela {...props} />
        {atual.id === 'caracteristicas' && (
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
