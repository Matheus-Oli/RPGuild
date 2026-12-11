import { Crown, Skull, UserRound } from 'lucide-react'
import { useState } from 'react'
import type { ImagemNoForm } from '@/features/campanhas/imagens'
import { FecharModal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { SeletorDeRetrato } from '../../../SeletorDeRetrato'
import { useCriarFicha } from '../../../useCriarFicha'
import { dadosIniciais, type DadosCoc } from '../dados'

function Cabecalho({ aoFechar }: { aoFechar: () => void }) {
  return (
    <div className="ed-cab">
      <div className="nf-tit">
        <h2 id="nf-tit">Novo NPC</h2>
        <span className="npc-selo">
          <Crown aria-hidden="true" size={13} strokeWidth={2} /> Ficha de NPC
        </span>
      </div>
      <FecharModal onClick={aoFechar} className="static" />
    </div>
  )
}

/**
 * O primeiro passo do mestre no Call of Cthulhu: investigador completo (o assistente do livro) ou a
 * ficha simplificada de NPC e criatura.
 */
export function EscolherTipoDeNpc({
  aoEscolher,
  aoFechar,
}: {
  aoEscolher: (tipo: 'investigator' | 'creature') => void
  aoFechar: () => void
}) {
  return (
    <>
      <Cabecalho aoFechar={aoFechar} />
      <div className="ed-corpo">
        <p className="fx-pq">Que tipo de ficha?</p>
        <div className="cr-tipos">
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('creature')}>
            <Skull aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>Ficha simplificada</b>
            <span className="fx-pq">
              NPC ou criatura, como o bloco de estatísticas do livro: características, PV, ataques,
              armadura, perícias principais, magias e a perda de Sanidade ao ver.
            </span>
          </button>
          <button type="button" className="cr-tipo" onClick={() => aoEscolher('investigator')}>
            <UserRound aria-hidden="true" size={22} strokeWidth={1.6} />
            <b>Investigador completo</b>
            <span className="fx-pq">
              A ficha inteira, pelo assistente de criação (ocupação livre, sem travas).
            </span>
          </button>
        </div>
      </div>
    </>
  )
}

/** A ficha simplificada nova: nome, retrato e o que é. Os números o mestre preenche na ficha. */
export function NovaCriatura({
  campanha,
  aoFechar,
  aoCriar,
  aoVoltar,
}: {
  campanha: DetalheDaCampanha
  aoFechar: () => void
  aoCriar: () => void
  aoVoltar: () => void
}) {
  const [nome, setNome] = useState('')
  const [tipo, setTipo] = useState('')
  const [retrato, setRetrato] = useState<ImagemNoForm>({ tipo: 'removida' })
  const { criar, criando, erro, erroNoNome, setErroNoNome } = useCriarFicha(campanha, aoCriar)
  const base = dadosIniciais()
  const dados: DadosCoc = {
    ...base,
    kind: 'creature',
    creature: { ...base.creature, type: tipo.trim(), hidden: ['app', 'edu'] },
  }
  return (
    <>
      <Cabecalho aoFechar={aoFechar} />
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
              placeholder="Ex.: Carniçal do cemitério"
              aria-invalid={!!erroNoNome}
              onChange={(e) => {
                setNome(e.target.value)
                setErroNoNome(null)
              }}
            />
            {erroNoNome && <span className="fx-pq text-vinho">{erroNoNome}</span>}
          </label>
          <label className="ed-campo">
            <span className="lb">O que é</span>
            <input
              value={tipo}
              maxLength={60}
              placeholder="Ex.: Carniçal, cultista, abissal"
              onChange={(e) => setTipo(e.target.value)}
            />
          </label>
          <p className="cr-nota">
            A ficha começa com as características em 50 (sem APA e EDU, que dá para mostrar de
            novo). Preencha os números do bloco da criatura na própria ficha.
          </p>
          {erro && <span className="fx-pq text-vinho">{erro}</span>}
        </div>
        <div className="ed-pe">
          <Button type="button" size="linha" onClick={aoVoltar}>
            VOLTAR
          </Button>
          <Button type="submit" size="linha" disabled={criando}>
            {criando ? 'CRIANDO…' : 'CRIAR NPC'}
          </Button>
        </div>
      </form>
    </>
  )
}
