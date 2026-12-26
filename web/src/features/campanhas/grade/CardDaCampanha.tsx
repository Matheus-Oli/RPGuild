import { CalendarDays, GripVertical, Settings } from 'lucide-react'
import type { ComponentProps } from 'react'
import { Link } from 'react-router'
import type { CardDaCampanha as Card } from '@/lib/api/campanhas'
import { diaEHora } from '@/lib/datas'
import { cn } from '@/lib/utils'
import { Etiqueta, FilaDeAvatares, FundoDaCampanha } from '../comum'
import { HASH_DAS_CONFIGURACOES } from '../pagina/secoes'
import { papelNaDica, siglaDoSistema } from '../textos'

/** O mestre e mais 5 jogadores; o resto da mesa vira "+N". */
const MAXIMO_NA_FILA = 6

interface CardDaCampanhaProps {
  card: Card
  meuId: string | undefined
  arrastando: boolean
  atraso: number
  alca: Omit<ComponentProps<'button'>, 'type'>
  /** Jogador: a engrenagem abre o "Sair da campanha" ali mesmo. */
  onSair: () => void
}

/** Card da grade: capa, sistema, papel, nome, mesa e próxima sessão. */
export function CardDaCampanha({
  card,
  meuId,
  arrastando,
  atraso,
  alca,
  onSair,
}: CardDaCampanhaProps) {
  const mestre = card.role === 'gm'
  const mesa = [
    { pessoa: card.gm, detalhe: papelNaDica('gm', card.gm.userId === meuId), mestre: true },
    ...card.players.map((p) => ({
      pessoa: p,
      detalhe: papelNaDica('player', p.userId === meuId),
    })),
  ]

  return (
    <div
      data-campanha={card.id}
      className={cn('camp-card camp-entra', arrastando && 'arrastando')}
      style={{ animationDelay: `${atraso}ms` }}
    >
      <button
        type="button"
        className="camp-alca"
        aria-label={`Arrastar ${card.name} para reordenar (ou use as setas)`}
        title="Arraste para reordenar"
        {...alca}
      >
        <GripVertical aria-hidden="true" size={18} strokeWidth={1.8} />
      </button>
      {mestre ? (
        <Link
          to={`/campanhas/${card.id}${HASH_DAS_CONFIGURACOES}`}
          state={{ daqui: true }}
          draggable={false}
          className="camp-engrenagem"
          aria-label={`Configurações de ${card.name}`}
          title="Configurações"
        >
          <Settings aria-hidden="true" size={18} strokeWidth={1.8} />
        </Link>
      ) : (
        <button
          type="button"
          className="camp-engrenagem"
          aria-label={`Sair de ${card.name}`}
          title="Sair da campanha"
          aria-haspopup="dialog"
          onClick={onSair}
        >
          <Settings aria-hidden="true" size={18} strokeWidth={1.8} />
        </button>
      )}
      <div className="flex flex-col">
        <FundoDaCampanha
          url={card.coverUrl}
          className="h-[150px] rounded-t-[17px] border-b"
          style={{ backgroundPosition: 'center 60%' }}
        />
        <div className="flex flex-col gap-2.5 px-5 py-[18px] max-lg:px-4 max-lg:py-4">
          <div className="flex flex-wrap gap-2">
            <Etiqueta>{siglaDoSistema(card.system)}</Etiqueta>
            <Etiqueta tom={mestre ? 'mestre' : 'jogador'}>{mestre ? 'MESTRE' : 'JOGADOR'}</Etiqueta>
          </div>
          {/* Cobre o card inteiro; os avatares ficam por cima, cada um com o link do perfil. */}
          <Link
            to={`/campanhas/${card.id}`}
            draggable={false}
            className="link-do-cartao text-[22px] leading-7 font-bold break-words"
          >
            {card.name}
          </Link>
          <FilaDeAvatares itens={mesa} maximo={MAXIMO_NA_FILA} />
          {card.nextSession && (
            <span className="flex items-center gap-2 text-[15px] text-muted-foreground tabular-nums">
              <CalendarDays aria-hidden="true" size={16} strokeWidth={1.6} />
              Próxima: {diaEHora(card.nextSession.start)}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
