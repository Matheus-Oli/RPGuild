import { ContextoDaPronta, useTituloDaCriacao } from './criacao'
import { Crown, UserRoundCheck } from 'lucide-react'
import { useEffect, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { ImagemNoForm } from '@/features/campanhas/imagens'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useTextoQueCabe } from './componentes/useTextoQueCabe'
import { aplicarRemendo, juntarRemendos } from './remendo'
import { SeletorDeRetrato } from './SeletorDeRetrato'
import { definicaoDoSistema } from './sistemas/registro'
import { useCriarFicha } from './useCriarFicha'

interface ModalNovaFichaProps {
  campanha: DetalheDaCampanha
  aberto: boolean
  /** O mestre já escolheu criar um personagem pronto (aba "Para os jogadores"). */
  pronto?: boolean
  onFechar: () => void
}

/**
 * "Nova ficha". O mestre diz antes se é um NPC ou um personagem pronto para um jogador usar. Se o sistema tem assistente de criação (D&D 2024),
 * ele abre primeiro; o "Criar ficha livre" leva ao formulário simples (nome, retrato e a
 * identidade que a definição do sistema pedir), para a ficha sem o livro.
 */
export function ModalNovaFicha({
  campanha,
  aberto,
  pronto = false,
  onFechar,
}: ModalNovaFichaProps) {
  const def = definicaoDoSistema(campanha.system.slug)
  const Assistente = def?.AssistenteDeCriacao
  const [tipoEscolhido, setTipo] = useState<'npc' | 'pronto' | null>(null)
  const mestre = campanha.role === 'gm'
  const tipo = !mestre ? 'jogador' : pronto ? 'pronto' : tipoEscolhido
  const [livre, setLivre] = useState(false)
  const [emAndamento, setEmAndamento] = useState(false)
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)
  const noAssistente = !!Assistente && !livre && tipo !== null

  const fechar = () => {
    setTipo(null)
    setLivre(false)
    setEmAndamento(false)
    setConfirmandoSaida(false)
    onFechar()
  }
  const pedirParaFechar = () => {
    if (noAssistente && emAndamento) setConfirmandoSaida(true)
    else fechar()
  }

  // O assistente fica só na memória: fechar a aba perde tudo, e o navegador avisa.
  const avisarAoSair = aberto && noAssistente && emAndamento
  useEffect(() => {
    if (!avisarAoSair) return
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [avisarAoSair])

  return (
    <Modal
      aberto={aberto}
      onFechar={pedirParaFechar}
      rotuloId="nf-tit"
      className={noAssistente ? 'ed-card cr-modal' : 'ed-card'}
    >
      {/* Montado só aberto: o formulário começa limpo a cada vez. */}
      <ContextoDaPronta.Provider value={tipo === 'pronto'}>
        {aberto &&
          (tipo === null ? (
            <EscolherTipo aoEscolher={setTipo} aoFechar={fechar} />
          ) : noAssistente && Assistente ? (
            <Assistente
              campanha={campanha}
              // O personagem pronto segue os passos do livro, como a ficha de um jogador.
              mestre={tipo === 'npc'}
              aoFechar={pedirParaFechar}
              aoCriar={fechar}
              aoMudarAndamento={setEmAndamento}
              aoFichaLivre={() => setLivre(true)}
            />
          ) : (
            <Formulario campanha={campanha} npc={tipo === 'npc'} onFechar={fechar} />
          ))}
      </ContextoDaPronta.Provider>
      {confirmandoSaida && (
        <div className="cr-sair" role="alertdialog" aria-labelledby="cr-sair-tit">
          <div className="cr-sair-caixa">
            <h3 id="cr-sair-tit">Sair da criação?</h3>
            <p>
              A ficha ainda não foi criada. O que você escolheu fica só nesta tela e se perde ao
              sair.
            </p>
            <div className="ed-pe">
              <Button type="button" size="linha" onClick={() => setConfirmandoSaida(false)}>
                CONTINUAR CRIANDO
              </Button>
              <Button type="button" size="linha" onClick={fechar}>
                SAIR
              </Button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

/** O primeiro passo do mestre: para quem é a ficha. */
function EscolherTipo({
  aoEscolher,
  aoFechar,
}: {
  aoEscolher: (tipo: 'npc' | 'pronto') => void
  aoFechar: () => void
}) {
  return (
    <>
      <div className="ed-cab">
        <h2 id="nf-tit">Nova ficha</h2>
        <FecharModal onClick={aoFechar} className="static" />
      </div>
      <div className="ed-corpo">
        <div className="cr-tipos">
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('npc')}>
            <Crown aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>NPC</b>
            <span className="fx-pq">Um personagem seu. Só você vê a ficha.</span>
          </button>
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('pronto')}>
            <UserRoundCheck aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>Personagem pronto</b>
            <span className="fx-pq">
              Para um jogador escolher e usar. Começa desligado, e você libera quando quiser.
            </span>
          </button>
        </div>
      </div>
    </>
  )
}

function Formulario({
  campanha,
  npc: mestre,
  onFechar,
}: Pick<ModalNovaFichaProps, 'campanha' | 'onFechar'> & { npc: boolean }) {
  const def = definicaoDoSistema(campanha.system.slug)
  const titulo = useTituloDaCriacao(mestre)
  const [inicial] = useState(() => def?.dadosIniciais())
  const [rascunho, setRascunho] = useState<Record<string, unknown> | null>(null)
  const [nome, setNome] = useState('')
  const [retrato, setRetrato] = useState<ImagemNoForm>({ tipo: 'removida' })
  const { criar, criando, erro, erroNoNome, setErroNoNome } = useCriarFicha(campanha, onFechar)
  const cancelarRef = useTextoQueCabe<HTMLButtonElement>()
  const criarRef = useTextoQueCabe<HTMLButtonElement>()
  const Campos = def?.CamposDoPersonagem
  const dados = inicial === undefined ? undefined : aplicarRemendo(inicial, rascunho ?? {})

  return (
    <>
      <div className="ed-cab">
        <div className="nf-tit">
          <h2 id="nf-tit">{titulo}</h2>
          {mestre && (
            <span className="npc-selo">
              <Crown aria-hidden="true" size={13} strokeWidth={2} /> Ficha de NPC
            </span>
          )}
        </div>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <form
        className="contents"
        onSubmit={(e) => {
          e.preventDefault()
          if (!criando) void criar(nome, retrato, dados)
        }}
      >
        <div className="ed-corpo">
          <SeletorDeRetrato retrato={retrato} aoMudar={setRetrato} nome={nome} />
          <label className="ed-campo">
            <span className="lb">Nome</span>
            <input
              data-autofoco
              value={nome}
              maxLength={80}
              autoComplete="off"
              placeholder={mestre ? 'Ex.: Guarda da cidade' : 'Nome do personagem'}
              aria-invalid={!!erroNoNome}
              onChange={(e) => {
                setNome(e.target.value)
                setErroNoNome(null)
              }}
            />
            {erroNoNome && <span className="fx-pq text-vinho">{erroNoNome}</span>}
          </label>
          {Campos && inicial !== undefined && (
            <Campos
              campanhaId={campanha.id}
              criando
              original={inicial}
              dados={dados}
              aoMudar={(r) =>
                setRascunho((atual) => juntarRemendos(atual, r as Record<string, unknown>))
              }
            />
          )}
          {def?.AssistenteDeCriacao && (
            <p className="cr-nota">
              Ficha livre: sem o livro, você preenche os números à mão na própria ficha.
            </p>
          )}
          {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
        </div>
        <div className="ed-pe">
          <Button ref={cancelarRef} type="button" size="linha" onClick={onFechar}>
            CANCELAR
          </Button>
          <Button ref={criarRef} type="submit" size="linha" disabled={criando}>
            {criando ? 'CRIANDO…' : mestre ? 'CRIAR NPC' : 'CRIAR FICHA'}
          </Button>
        </div>
      </form>
    </>
  )
}
