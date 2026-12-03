import { useQueryClient } from '@tanstack/react-query'
import { Crown, ImagePlus, RefreshCw, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { RETRATO, type ImagemNoForm } from '@/features/campanhas/imagens'
import { usePreviaDaImagem, useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { chaveDasFichas, criarFicha } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import { enviarImagem } from '@/lib/api/uploads'
import { iniciais } from '@/lib/pessoas'
import { useTextoQueCabe } from './componentes/useTextoQueCabe'
import { aplicarRemendo, juntarRemendos } from './remendo'
import { definicaoDoSistema } from './sistemas/registro'

interface ModalNovaFichaProps {
  campanha: DetalheDaCampanha
  aberto: boolean
  onFechar: () => void
}

/**
 * "Nova ficha" (ou "Novo NPC", para o mestre): nome, retrato e a identidade que a definição do
 * sistema pedir. O passo a passo com as escolhas do livro vem com o Conteúdo D&D.
 */
export function ModalNovaFicha({ campanha, aberto, onFechar }: ModalNovaFichaProps) {
  // Montado só aberto: o formulário começa limpo a cada vez.
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="nf-tit" className="ed-card">
      {aberto && <Formulario campanha={campanha} onFechar={onFechar} />}
    </Modal>
  )
}

function Formulario({ campanha, onFechar }: Omit<ModalNovaFichaProps, 'aberto'>) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const def = definicaoDoSistema(campanha.system.slug)
  const mestre = campanha.role === 'gm'
  const [inicial] = useState(() => def?.dadosIniciais())
  const [rascunho, setRascunho] = useState<Record<string, unknown> | null>(null)
  const [nome, setNome] = useState('')
  const [erroNoNome, setErroNoNome] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [criando, setCriando] = useState(false)
  const [retrato, setRetrato] = useState<ImagemNoForm>({ tipo: 'removida' })
  const seletor = useSeletorDeImagem(RETRATO, setRetrato)
  const previa = usePreviaDaImagem(retrato, null)
  const cancelarRef = useTextoQueCabe<HTMLButtonElement>()
  const criarRef = useTextoQueCabe<HTMLButtonElement>()
  const Campos = def?.CamposDoPersonagem
  const dados = inicial === undefined ? undefined : aplicarRemendo(inicial, rascunho ?? {})

  const criar = async () => {
    const limpo = nome.trim()
    if (!limpo) {
      setErroNoNome('Dê um nome ao personagem.')
      return
    }
    if (limpo.length > 80) {
      setErroNoNome('Use até 80 caracteres.')
      return
    }
    setErro(null)
    setErroNoNome(null)
    setCriando(true)
    try {
      const portraitPath =
        retrato.tipo === 'nova' ? await enviarImagem(retrato.imagem, 'portrait') : undefined
      const data = {
        ...((dados ?? {}) as Record<string, unknown>),
        system: campanha.system.slug,
      }
      const ficha = await criarFicha(campanha.id, { name: limpo, portraitPath, data })
      void queryClient.invalidateQueries({ queryKey: chaveDasFichas(campanha.id) })
      onFechar()
      await navigate(`/campanhas/${campanha.id}/fichas/${ficha.id}`)
    } catch (e) {
      const doNome = isApiError(e) ? e.problem.errors?.name?.[0] : undefined
      if (doNome) setErroNoNome(doNome)
      else setErro(mensagemDoErro(e))
      setCriando(false)
    }
  }

  return (
    <>
      <div className="ed-cab">
        <div className="nf-tit">
          <h2 id="nf-tit">{mestre ? 'Novo NPC' : 'Nova ficha'}</h2>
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
          if (!criando) void criar()
        }}
      >
        <div className="ed-corpo">
          <div className="nf-quem">
            {seletor.elemento}
            <span className="nf-retrato" aria-hidden="true">
              {previa ? <img src={previa} alt="" /> : iniciais(nome.trim() || '?')}
            </span>
            <div className="nf-retrato-acoes">
              <span className="lb">Retrato (opcional)</span>
              <div className="bj-chips">
                <button type="button" className="bj-link" onClick={seletor.abrir}>
                  {previa ? (
                    <RefreshCw aria-hidden="true" size={14} strokeWidth={1.8} />
                  ) : (
                    <ImagePlus aria-hidden="true" size={14} strokeWidth={1.8} />
                  )}{' '}
                  {previa ? 'Trocar' : 'Escolher imagem'}
                </button>
                {previa && (
                  <button
                    type="button"
                    className="bj-link"
                    onClick={() => setRetrato({ tipo: 'removida' })}
                  >
                    <Trash2 aria-hidden="true" size={14} strokeWidth={1.8} /> Remover
                  </button>
                )}
              </div>
              <span className={seletor.erro ? 'fx-pq text-vinho' : 'fx-pq'}>
                {seletor.erro ?? 'Recortado em quadrado.'}
              </span>
            </div>
          </div>
          <label className="ed-campo">
            <span className="lb">Nome</span>
            <input
              data-autofoco
              value={nome}
              maxLength={80}
              autoComplete="off"
              placeholder={mestre ? 'Ex.: Capitã Ysra' : 'Ex.: Rowan'}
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
              criando
              original={inicial}
              dados={dados}
              aoMudar={(r) =>
                setRascunho((atual) => juntarRemendos(atual, r as Record<string, unknown>))
              }
            />
          )}
          <p className="cr-nota">
            Em breve: criar a ficha passo a passo, com as escolhas do livro.
          </p>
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
