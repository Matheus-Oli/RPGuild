import { Dices, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useId, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Faces } from '@/features/rolagens/Faces'
import { formulaDaRolagem, naturalDaRolagem, testeDaRolagem } from '@/features/rolagens/regras'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import { useRolagensDaFicha, type ModoDaRolagem, type Rolagem } from '@/lib/api/rolagens'
import { quandoFoi } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { DicaInfo } from '../componentes/DicaInfo'

const DICA_DA_VANTAGEM =
  'Vantagem: rola 2d20 e fica com o maior. Desvantagem: rola 2d20 e fica com o menor. Se tiver as duas, elas se anulam.'

const MODOS: { id: ModoDaRolagem; rotulo: string }[] = [
  { id: 'normal', rotulo: 'NORMAL' },
  { id: 'advantage', rotulo: 'VANTAGEM' },
  { id: 'disadvantage', rotulo: 'DESVANT.' },
]

interface ConteudoProps {
  fichaId: string
  /** Dono da ficha: tem o seletor e o convite para rolar. */
  podeRolar: boolean
  /** O mestre vê quem rolou. */
  mestre: boolean
  modo: ModoDaRolagem
  aoMudarModo: (modo: ModoDaRolagem) => void
}

function LinhaDoHistorico({ rolagem, mestre }: { rolagem: Rolagem; mestre: boolean }) {
  const natural = naturalDaRolagem(rolagem)
  return (
    <li className="rf-hist-item">
      <div className="rf-hist-topo">
        <b>{testeDaRolagem(rolagem)}</b>
        <time dateTime={rolagem.createdAt}>{quandoFoi(rolagem.createdAt)}</time>
      </div>
      <div className="rf-hist-corpo">
        <div className="rf-hist-det">
          <span className={cn('rf-hist-form num', rolagem.mode !== 'normal' && rolagem.mode)}>
            {formulaDaRolagem(rolagem)}
          </span>
          <Faces rolagem={rolagem} />
          {mestre && <span className="rf-hist-quem">por {rolagem.author.name}</span>}
        </div>
        <span className={cn('rf-hist-total num', natural === 20 && 'vinte', natural === 1 && 'um')}>
          {rolagem.total ?? '—'}
        </span>
      </div>
    </li>
  )
}

/** O conteúdo do painel (igual no PC e no bottom sheet do celular). */
function ConteudoDasRolagens({ fichaId, podeRolar, mestre, modo, aoMudarModo }: ConteudoProps) {
  const historico = useRolagensDaFicha(fichaId)
  const itens = historico.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <>
      {podeRolar && (
        <div className="rf-modo">
          <span className="rf-modo-tit">
            Próxima rolagem de d20
            <DicaInfo texto={DICA_DA_VANTAGEM} />
          </span>
          <div className="rf-modo-bts" role="group" aria-label="Próxima rolagem de d20">
            {MODOS.map((m) => (
              <button
                key={m.id}
                type="button"
                className={m.id}
                aria-pressed={modo === m.id}
                onClick={() => aoMudarModo(m.id)}
              >
                {m.rotulo}
              </button>
            ))}
          </div>
          <p className="rf-convite">Clique em qualquer bônus da ficha para rolar.</p>
        </div>
      )}
      <ul className="rf-hist" aria-label="Histórico de rolagens">
        {itens.map((r) => (
          <LinhaDoHistorico key={r.id} rolagem={r} mestre={mestre} />
        ))}
        {historico.isPending && <li className="rf-hist-vazio">Carregando…</li>}
        {historico.isError && (
          <li className="rf-hist-vazio">
            Não foi possível carregar as rolagens.{' '}
            <button type="button" className="bj-link" onClick={() => void historico.refetch()}>
              Tentar de novo
            </button>
          </li>
        )}
        {historico.isSuccess && !itens.length && (
          <li className="rf-hist-vazio">Nenhuma rolagem nos últimos 7 dias.</li>
        )}
        {historico.hasNextPage && (
          <li>
            <button
              type="button"
              className="rf-mais"
              disabled={historico.isFetchingNextPage}
              onClick={() => void historico.fetchNextPage()}
            >
              {historico.isFetchingNextPage ? 'Carregando…' : 'Carregar mais'}
            </button>
          </li>
        )}
        <li className="rf-hist-pe">As rolagens ficam guardadas por 7 dias.</li>
      </ul>
    </>
  )
}

const CHAVE_DO_PAINEL = 'rpguild-painel-rolagens'

/** PC: o painel ROLAGENS ao lado da ficha, que recolhe numa coluna estreita (como no protótipo). */
export function PainelDeRolagens(props: ConteudoProps) {
  const [aberto, setAberto] = useState(() => lerJson(CHAVE_DO_PAINEL, true))
  const alternar = () => {
    setAberto(!aberto)
    gravarJson(CHAVE_DO_PAINEL, !aberto)
  }
  return (
    <aside
      className={cn('rf-painel', !aberto && 'recolhido')}
      aria-label="Rolagens"
      data-tour="ficha-rolagens"
    >
      <div className="rf-painel-cab">
        {aberto && <span className="rf-painel-tit">ROLAGENS</span>}
        <button
          type="button"
          className="rf-painel-bt"
          aria-label={aberto ? 'Recolher rolagens' : 'Abrir rolagens'}
          aria-expanded={aberto}
          title={aberto ? 'Recolher rolagens' : 'Abrir rolagens'}
          onClick={alternar}
        >
          {aberto ? (
            <PanelRightClose aria-hidden="true" size={18} strokeWidth={1.6} />
          ) : (
            <PanelRightOpen aria-hidden="true" size={18} strokeWidth={1.6} />
          )}
        </button>
      </div>
      {aberto && (
        <AreaDeRolagem rotulo="Rolagens">
          <div className="rf-painel-corpo">
            <ConteudoDasRolagens {...props} />
          </div>
        </AreaDeRolagem>
      )}
    </aside>
  )
}

/** Celular: o botão flutuante "Rolagens" abre o mesmo conteúdo num bottom sheet. */
export function RolagensNoCelular(props: ConteudoProps) {
  const [aberto, setAberto] = useState(false)
  const tituloId = useId()
  return (
    <>
      <button
        type="button"
        className="botao-flutuante"
        aria-haspopup="dialog"
        data-tour="ficha-rolagens"
        onClick={() => setAberto(true)}
      >
        <Dices aria-hidden="true" size={18} strokeWidth={1.8} />
        Rolagens
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId={tituloId}
        className="ag-folha rf-folha"
      >
        <div className="rf-folha-cab">
          <h2 id={tituloId}>Rolagens</h2>
          <FecharModal onClick={() => setAberto(false)} />
        </div>
        <ConteudoDasRolagens {...props} />
      </Modal>
    </>
  )
}
