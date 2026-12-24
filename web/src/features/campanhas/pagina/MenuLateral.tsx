import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  MonitorPlay,
  PanelLeftClose,
  PanelLeftOpen,
  Volume2,
} from 'lucide-react'
import { useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { gravarJson, lerJson } from '@/lib/armazenamento'
import { cn } from '@/lib/utils'
import type { AreaDaCampanha, IdDaArea } from './areas'
import { useNovidades } from './novidades'
import { ancoraDaSecao, SECOES, type IdDaSecao } from './secoes'

export interface MenuDaCampanhaProps {
  /** As áreas que esta pessoa vê, já sem as seções que a campanha não tem. */
  areas: AreaDaCampanha[]
  area: IdDaArea
  /** A seção que está na tela, dentro da área aberta. */
  atual: IdDaSecao
  /** `semAtalhos`: o menu está só com os ícones, então as seções da área não aparecem nele. */
  irParaArea: (id: IdDaArea, semAtalhos?: boolean) => void
  irPara: (id: IdDaSecao) => void
  /** A seção é novidade e a pessoa ainda não abriu. */
  ehNova: (id: IdDaSecao) => boolean
  /** Mensagens não lidas no chat da campanha. */
  naoLidas: number
  /** Há gente no chat de voz agora. */
  naChamada: boolean
}

/** Quantas mensagens do chat faltam ler. */
export const ContaDoChat = ({ total }: { total: number }) => (
  <span className="camp-conta">
    {total > 99 ? '99+' : total}
    <span className="sr-only"> não lidas</span>
  </span>
)

export const EmChamada = () => (
  <span className="camp-em-chamada" title="Chamada de voz aberta">
    <Volume2 aria-hidden="true" size={14} strokeWidth={2.2} />
    <span className="sr-only">Chamada de voz aberta</span>
  </span>
)

export const Selo = () => <span className="camp-novidade">Novidade!</span>

/** Abaixo disto o menu do site não cabe ao lado da barra inteira: ela fica só com os ícones. */
const ESTREITO = '(max-width: 1279.98px)'
const CHAVE_RECOLHIDO = 'rpguild-menu-da-campanha-recolhido'

function useTelaEstreita() {
  return useSyncExternalStore(
    (avisar) => {
      const media = window.matchMedia(ESTREITO)
      media.addEventListener('change', avisar)
      return () => media.removeEventListener('change', avisar)
    },
    () => window.matchMedia(ESTREITO).matches,
    () => false,
  )
}

/** Os atalhos da área aberta, ligados a ela por uma linha que acompanha a seção na tela. */
function Ramos({
  secoes,
  atual,
  irPara,
  ehNova,
}: {
  secoes: IdDaSecao[]
  atual: IdDaSecao
  irPara: (id: IdDaSecao) => void
  ehNova: (id: IdDaSecao) => boolean
}) {
  const ondeEsta = secoes.indexOf(atual)
  return (
    <ul className="camp-ramos">
      {secoes.map((id, i) => {
        const { titulo, icone: Icone } = SECOES.find((s) => s.id === id)!
        const ativa = i === ondeEsta
        return (
          <li key={id} className={cn('camp-ramo', ativa && 'ativo', i < ondeEsta && 'caminho')}>
            {ativa && <ChevronRight aria-hidden="true" size={12} className="camp-ramo-ponta" />}
            <a
              href={`#${ancoraDaSecao(id)}`}
              className="camp-ramo-link"
              aria-current={ativa ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault()
                irPara(id)
              }}
            >
              <Icone aria-hidden="true" size={20} strokeWidth={1.7} />
              {titulo}
              {ehNova(id) && <Selo />}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * PC: a barra colada na borda esquerda, da altura da tela, como a de um painel. O site inteiro (menu,
 * banner, conteúdo e rodapé) anda para a direita dela. Recolhe para só os ícones, e o navegador
 * lembra a escolha.
 */
export function MenuLateral({
  campanhaId,
  nome,
  areas,
  area,
  atual,
  irParaArea,
  irPara,
  ehNova,
  naoLidas,
  naChamada,
}: MenuDaCampanhaProps & { campanhaId: string; nome: string }) {
  const estreita = useTelaEstreita()
  const { ehNova: ehNovidade, marcarVista } = useNovidades()
  const sessaoNova = ehNovidade('modo-sessao')
  const [recolhido, setRecolhido] = useState(() => lerJson(CHAVE_RECOLHIDO, false))
  /** Clicar na área que já está aberta esconde os atalhos dela; trocar de área mostra de novo. */
  const [semRamos, setSemRamos] = useState(false)
  const soIcones = estreita || recolhido
  const Alternar = recolhido ? PanelLeftOpen : PanelLeftClose
  const rotulo = recolhido ? 'Expandir menu' : 'Recolher menu'

  return createPortal(
    <aside className={cn('camp-lat', soIcones && 'recolhida')}>
      <div className="camp-lat-topo">
        <Link to="/campanhas" className="camp-lat-voltar" title="Voltar para Campanhas">
          <ArrowLeft aria-hidden="true" size={18} strokeWidth={1.8} />
          <span className={cn(soIcones && 'sr-only')}>Campanhas</span>
        </Link>
        {!estreita && (
          <button
            type="button"
            className="camp-lat-recolher"
            title={rotulo}
            aria-label={rotulo}
            aria-expanded={!recolhido}
            onClick={() => {
              gravarJson(CHAVE_RECOLHIDO, !recolhido)
              setRecolhido(!recolhido)
            }}
          >
            <Alternar aria-hidden="true" size={22} strokeWidth={1.7} />
          </button>
        )}
      </div>
      {!soIcones && <p className="camp-lat-nome">{nome}</p>}
      <Link
        to={`/campanhas/${campanhaId}/sessao`}
        className="camp-lat-sessao"
        data-tour="campanha-modo-sessao"
        title="Modo sessão: ficha, mapa, bandeja, música e chat numa tela só"
        onClick={() => marcarVista('modo-sessao')}
      >
        <MonitorPlay aria-hidden="true" size={22} strokeWidth={1.7} />
        <span className={cn('flex-auto', soIcones && 'sr-only')}>Modo sessão</span>
        {sessaoNova && (soIcones ? <span className="camp-novidade-ponto" /> : <Selo />)}
      </Link>
      <nav aria-label="Seções da campanha" className="camp-lat-meio" data-tour="campanha-menu">
        <ul className="camp-painel-lista">
          {areas.map(({ id, titulo, icone: Icone, secoes }) => {
            const ativa = id === area
            const temRamos = !soIcones && secoes.length > 1
            const aberta = temRamos && ativa && !semRamos
            // Com os atalhos à vista, o selo fica no atalho, e não na área.
            const conta = id === 'chat' ? naoLidas : 0
            const ligada = id === 'chat' && naChamada
            const nova = !conta && !ligada && !aberta && secoes.some(ehNova)
            return (
              <li key={id}>
                <button
                  type="button"
                  className={cn('camp-painel-item', ativa && 'ativa')}
                  aria-current={ativa ? 'page' : undefined}
                  aria-expanded={temRamos ? aberta : undefined}
                  title={soIcones ? (nova ? `${titulo} (novidade)` : titulo) : undefined}
                  onClick={() => {
                    if (ativa && temRamos) {
                      setSemRamos(!semRamos)
                      return
                    }
                    setSemRamos(false)
                    irParaArea(id, soIcones)
                  }}
                >
                  <Icone aria-hidden="true" size={24} strokeWidth={1.6} />
                  <span className={cn('flex-auto', soIcones && 'sr-only')}>{titulo}</span>
                  {ligada && <EmChamada />}
                  {conta > 0 && <ContaDoChat total={conta} />}
                  {nova && (soIcones ? <span className="camp-novidade-ponto" /> : <Selo />)}
                  {temRamos && (
                    <ChevronDown
                      aria-hidden="true"
                      size={18}
                      strokeWidth={2}
                      className={cn('camp-painel-seta', aberta && 'aberta')}
                    />
                  )}
                </button>
                {aberta && <Ramos secoes={secoes} atual={atual} irPara={irPara} ehNova={ehNova} />}
              </li>
            )
          })}
        </ul>
      </nav>
    </aside>,
    document.body,
  )
}
