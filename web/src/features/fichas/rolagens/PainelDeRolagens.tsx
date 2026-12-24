import { Dices, EyeOff, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { BotaoRevelar } from '@/features/rolagens/BotaoRevelar'
import { SITUACIONAIS } from '@/features/rolagens/checkFu'
import { Faces } from '@/features/rolagens/Faces'
import { formulaDaRolagem, naturalDaRolagem, testeDaRolagem } from '@/features/rolagens/regras'
import { resultadoDaRolagem } from '@/features/rolagens/resultado'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import {
  etiquetaDaVisibilidade,
  semValores,
  useRolagensDaFicha,
  type ModoDaRolagem,
  type Rolagem,
} from '@/lib/api/rolagens'
import { quandoFoi } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { DicaInfo } from '../componentes/DicaInfo'
import type { TipoDeRolagem } from '../sistemas/tipos'

const DICA_DA_VANTAGEM =
  'Vantagem: rola 2d20 e fica com o maior. Desvantagem: rola 2d20 e fica com o menor. Se tiver as duas, elas se anulam.'

const DICA_DO_SITUACIONAL =
  'Quando a situação ajuda ou atrapalha, o mestre pode dar +2 ou −2 no resultado do teste. Vale só para a próxima rolagem.'

const DICA_DOS_DADOS_EXTRAS =
  'Dado de bônus: rola mais um dado das dezenas e fica com o menor resultado. Dado de penalidade: fica com o maior. O mestre diz quando há; um anula o outro, até 2 de cada.'

/** Os dados de bônus (positivo) e de penalidade (negativo) do Call of Cthulhu. */
const EXTRAS: { id: number; rotulo: string; classe: string; titulo: string }[] = [
  { id: -2, rotulo: '−2', classe: 'disadvantage', titulo: '2 dados de penalidade' },
  { id: -1, rotulo: '−1', classe: 'disadvantage', titulo: '1 dado de penalidade' },
  { id: 0, rotulo: 'NORMAL', classe: 'normal', titulo: 'Sem dados extras' },
  { id: 1, rotulo: '+1', classe: 'advantage', titulo: '1 dado de bônus' },
  { id: 2, rotulo: '+2', classe: 'advantage', titulo: '2 dados de bônus' },
]

/** O modificador situacional do Fabula Ultima, no mesmo seletor. */
const EXTRAS_DO_FU = SITUACIONAIS.map((s) => ({
  ...s,
  classe: s.id < 0 ? 'disadvantage' : s.id > 0 ? 'advantage' : 'normal',
}))

/** Os sistemas que trocam a vantagem do d20 por um seletor de números. */
const SELETOR_DE_EXTRAS = {
  d100: {
    titulo: 'Dados de bônus e de penalidade',
    rotulo: 'Dados de bônus e de penalidade da próxima rolagem',
    dica: DICA_DOS_DADOS_EXTRAS,
    opcoes: EXTRAS,
    convite: 'Clique em qualquer perícia ou característica da ficha para rolar.',
  },
  fu: {
    titulo: 'Modificador situacional',
    rotulo: 'Modificador situacional da próxima rolagem',
    dica: DICA_DO_SITUACIONAL,
    opcoes: EXTRAS_DO_FU,
    convite: 'No card Testes, clique em dois atributos (ou num teste frequente) para rolar.',
  },
}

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
  /** Como o sistema rola: no `d100` e no `fu`, o seletor de extras fica no lugar da vantagem. */
  rolagem?: TipoDeRolagem
  extras?: number
  aoMudarExtras?: (extras: number) => void
  /** Os botões do sistema na última rolagem (forçar, Sorte, Trait, Bond), só para o dono. */
  acoes?: (rolagem: Rolagem) => ReactNode
  /** A próxima rolagem sai escondida (só o dono e o mestre veem). Sem a função, não há o botão. */
  escondida: boolean
  aoMudarEscondida?: (escondida: boolean) => void
}

function LinhaDoHistorico({
  rolagem,
  mestre,
  acoes,
}: {
  rolagem: Rolagem
  mestre: boolean
  acoes?: (rolagem: Rolagem) => ReactNode
}) {
  const sem = semValores(rolagem)
  const natural = sem ? null : naturalDaRolagem(rolagem)
  const resultado = sem ? null : resultadoDaRolagem(rolagem)
  const etiqueta = etiquetaDaVisibilidade(rolagem)
  return (
    <li className="rf-hist-item">
      <div className="rf-hist-topo">
        <b>
          {testeDaRolagem(rolagem)}
          {etiqueta && (
            <span className="bj-tag" title={etiqueta.dica}>
              {etiqueta.texto}
            </span>
          )}
          <BotaoRevelar rolagem={rolagem} />
        </b>
        <time dateTime={rolagem.createdAt}>{quandoFoi(rolagem.createdAt)}</time>
      </div>
      <div className="rf-hist-corpo">
        <div className="rf-hist-det">
          <span className={cn('rf-hist-form num', rolagem.mode !== 'normal' && rolagem.mode)}>
            {formulaDaRolagem(rolagem)}
          </span>
          {sem ? (
            <span className="bj-borra" aria-label="Valores escondidos">
              ?
            </span>
          ) : (
            <Faces rolagem={rolagem} />
          )}
          {mestre && <span className="rf-hist-quem">por {rolagem.author.name}</span>}
        </div>
        <span
          className={cn(
            'rf-hist-total num',
            sem && 'bj-borra',
            natural === 20 && 'vinte',
            natural === 1 && 'um',
          )}
          aria-label={sem ? 'Total escondido' : undefined}
        >
          {sem ? '?' : (rolagem.total ?? '—')}
        </span>
      </div>
      {resultado && <div className={cn('rf-hist-nivel', resultado.classe)}>{resultado.texto}</div>}
      {!sem && rolagem.check?.pushNote && (
        <div className="rf-hist-nota">“{rolagem.check.pushNote}”</div>
      )}
      {acoes?.(rolagem)}
    </li>
  )
}

/** Como sai a próxima rolagem: vantagem, dados extras ou modificador, e se ela é escondida. */
export function SeletorDaRolagem({
  podeRolar,
  modo,
  aoMudarModo,
  rolagem,
  extras = 0,
  aoMudarExtras,
  escondida,
  aoMudarEscondida,
}: Omit<ConteudoProps, 'fichaId' | 'mestre' | 'acoes'>) {
  if (!podeRolar) return null
  const seletor = rolagem === 'd100' || rolagem === 'fu' ? SELETOR_DE_EXTRAS[rolagem] : null
  return (
    <div className="rf-modo">
      {seletor ? (
        <>
          <span className="rf-modo-tit">
            {seletor.titulo}
            <DicaInfo texto={seletor.dica} />
          </span>
          <div className="rf-modo-bts rf-extras" role="group" aria-label={seletor.rotulo}>
            {seletor.opcoes.map((m) => (
              <button
                key={m.id}
                type="button"
                className={m.classe}
                title={m.titulo}
                aria-label={m.titulo}
                aria-pressed={extras === m.id}
                onClick={() => aoMudarExtras?.(m.id)}
              >
                {m.rotulo}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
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
        </>
      )}
      {aoMudarEscondida && (
        <button
          type="button"
          className="bj-oc rf-escondida"
          aria-pressed={escondida}
          onClick={() => aoMudarEscondida(!escondida)}
        >
          <EyeOff aria-hidden="true" size={18} strokeWidth={1.8} />
          <span>
            <b>Próxima rolagem escondida</b>
            <small>Só você e o mestre veem o resultado. Você pode revelar depois.</small>
          </span>
          <span className="bj-sw" aria-hidden="true" />
        </button>
      )}
      <p className="rf-convite">
        {seletor?.convite ?? 'Clique em qualquer bônus da ficha para rolar.'}
      </p>
    </div>
  )
}

/** As últimas rolagens da ficha, com as ações do sistema na mais recente. */
export function HistoricoDasRolagens({
  fichaId,
  mestre,
  acoes,
}: Pick<ConteudoProps, 'fichaId' | 'mestre' | 'acoes'>) {
  const historico = useRolagensDaFicha(fichaId)
  const itens = historico.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <ul className="rf-hist" aria-label="Histórico de rolagens">
      {itens.map((r, i) => (
        // As ações do sistema só na última rolagem da ficha (a mais recente).
        <LinhaDoHistorico
          key={r.id}
          rolagem={r}
          mestre={mestre}
          acoes={i === 0 ? acoes : undefined}
        />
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
  )
}

/** O conteúdo do painel (igual no PC e no bottom sheet do celular). */
function ConteudoDasRolagens(props: ConteudoProps) {
  return (
    <>
      <SeletorDaRolagem {...props} />
      <HistoricoDasRolagens {...props} />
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
