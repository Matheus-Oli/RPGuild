import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Info, LogIn, Mail, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import {
  aceitarConvite,
  chaveDasCampanhas,
  chaveDoConvite,
  ehCardCompleto,
  recusarConvite,
  useCardDoConvite,
  type CardDoConvite,
  type StatusDoConvite,
} from '@/lib/api/campanhas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'
import { cn } from '@/lib/utils'
import { Etiqueta, FundoDaCampanha } from '../comum'
import { siglaDoSistema } from '../textos'

type Tom = 'azul' | 'vinho' | 'neutro'

/** Caixa de resposta do convite (entrou, recusado, outra pessoa, entre para responder). */
function Resposta({
  tom,
  icone,
  titulo,
  children,
}: {
  tom: Tom
  icone: ReactNode
  titulo: string
  children: ReactNode
}) {
  return (
    <div
      role="status"
      className={cn(
        'cv-resposta flex items-center gap-3 rounded-[14px] px-4 py-3.5',
        tom === 'azul' && 'bg-[rgb(var(--azul-escuro-rgb)/0.1)] text-azul-escuro',
        tom === 'vinho' && 'bg-[rgb(var(--vinho-rgb)/0.08)] text-vinho',
        tom === 'neutro' && 'border text-muted-foreground',
      )}
    >
      <span
        className={cn(
          'flex size-9 flex-none items-center justify-center rounded-full',
          tom === 'azul' && 'bg-azul-escuro text-papiro',
          tom === 'vinho' && 'bg-vinho text-papiro',
          tom === 'neutro' && 'bg-[rgb(var(--tinta-rgb)/0.08)] text-tinta',
        )}
      >
        {icone}
      </span>
      <span>
        <b className="text-[inherit]">{titulo}</b>
        <br />
        <span className="text-muted-foreground">{children}</span>
      </span>
    </div>
  )
}

/** O cartão do convite: imagem, selo, título e o conteúdo de cada estado. */
function Cartao({
  imagem,
  titulo,
  children,
}: {
  imagem: string | null
  titulo: ReactNode
  children: ReactNode
}) {
  return (
    <article className="camp-entra mx-auto w-full max-w-[680px] overflow-hidden rounded-[18px] border bg-papiro">
      <FundoDaCampanha url={imagem} className="relative h-[220px] max-lg:h-[160px]">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgb(var(--tinta-rgb)/0)_30%,rgb(var(--tinta-rgb)/0.55)_100%)]"
        />
        <span className="absolute bottom-4 left-5 inline-flex h-7 items-center gap-1.5 rounded-full bg-[rgb(var(--papiro-rgb)/0.92)] px-3 text-[13px] font-bold tracking-[0.04em] text-vinho">
          <Mail aria-hidden="true" size={14} strokeWidth={2} />
          CONVITE PARA CAMPANHA
        </span>
      </FundoDaCampanha>
      <div className="flex flex-col gap-[18px] px-8 pt-7 pb-8 max-lg:px-5 max-lg:pt-5 max-lg:pb-6">
        {titulo}
        {children}
      </div>
    </article>
  )
}

const Botoes = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap gap-2.5 [&>*]:flex-[1_1_0]">{children}</div>
)

const VoltarParaCampanhas = () => (
  <Botoes>
    <Button asChild>
      <Link to="/campanhas">VOLTAR PARA CAMPANHAS</Link>
    </Button>
  </Botoes>
)

const TEXTO_DO_STATUS: Record<Exclude<StatusDoConvite, 'pending'>, [string, string]> = {
  accepted: ['Este convite já foi aceito.', 'A campanha está na sua grade.'],
  declined: ['Este convite foi recusado.', 'Ele não vale mais.'],
  canceled: ['Este convite foi cancelado.', 'O mestre cancelou o convite.'],
}

function ConviteCompleto({ card }: { card: CardDoConvite }) {
  const queryClient = useQueryClient()
  const [enviando, setEnviando] = useState(false)
  const [resposta, setResposta] = useState<'aceito' | 'recusado' | null>(null)
  const { campaign, gm } = card

  const responder = async (aceitar: boolean) => {
    setEnviando(true)
    try {
      await (aceitar ? aceitarConvite(card.id) : recusarConvite(card.id))
      setResposta(aceitar ? 'aceito' : 'recusado')
      void queryClient.invalidateQueries({ queryKey: chaveDasCampanhas })
    } catch (erro) {
      avisar(
        isApiError(erro) && erro.problem.detail
          ? erro.problem.detail
          : 'Não foi possível responder. Tente de novo.',
        'erro',
      )
      void queryClient.invalidateQueries({ queryKey: chaveDoConvite(card.id) })
    } finally {
      setEnviando(false)
    }
  }

  const nomes = card.members.map((m) => m.name)
  const mesa = (
    <div className="flex items-center gap-3 rounded-[14px] bg-[rgb(var(--papiro-escuro-rgb)/0.35)] px-4 py-3.5">
      <div className="flex flex-none pl-2">
        {card.members.map((m) => (
          <span
            key={m.userId}
            aria-hidden="true"
            className="-ml-2 flex size-8 items-center justify-center overflow-hidden rounded-full border-2 border-papiro bg-papiro-escuro text-xs font-bold"
          >
            {m.avatarUrl ? (
              <img src={m.avatarUrl} alt="" className="size-full object-cover" />
            ) : (
              iniciais(m.name)
            )}
          </span>
        ))}
      </div>
      <span className="text-[15px] leading-[21px] text-muted-foreground">
        {nomes.map((nome, i) => (
          <span key={`${nome}-${i}`}>
            <b className="text-tinta">{nome}</b>
            {i < nomes.length - 2 ? ', ' : i === nomes.length - 2 ? ' e ' : ''}
          </span>
        ))}{' '}
        {nomes.length > 1 ? 'já estão na mesa.' : 'já está na mesa.'}
      </span>
    </div>
  )

  let acoes: ReactNode
  if (resposta === 'aceito') {
    acoes = (
      <>
        <Resposta
          tom="azul"
          icone={<Check aria-hidden="true" size={18} strokeWidth={2} />}
          titulo="Você entrou na campanha!"
        >
          O mestre foi avisado.
        </Resposta>
        <Botoes>
          <Button asChild>
            <Link to={`/campanhas/${campaign.id}`}>ABRIR CAMPANHA</Link>
          </Button>
        </Botoes>
      </>
    )
  } else if (resposta === 'recusado') {
    acoes = (
      <>
        <Resposta
          tom="vinho"
          icone={<X aria-hidden="true" size={18} strokeWidth={2} />}
          titulo="Convite recusado."
        >
          {gm.name} só fica sabendo que você não vai participar.
        </Resposta>
        <VoltarParaCampanhas />
      </>
    )
  } else if (card.status !== 'pending') {
    const [titulo, texto] = TEXTO_DO_STATUS[card.status]
    acoes = (
      <>
        <Resposta tom="neutro" icone={<Info aria-hidden="true" size={18} />} titulo={titulo}>
          {texto}
        </Resposta>
        <VoltarParaCampanhas />
      </>
    )
  } else if (card.canRespond) {
    acoes = (
      <>
        <Botoes>
          <Button type="button" disabled={enviando} onClick={() => void responder(true)}>
            <Check aria-hidden="true" size={18} strokeWidth={1.8} />
            ACEITAR CONVITE
          </Button>
          <Button
            type="button"
            variant="perigo"
            disabled={enviando}
            onClick={() => void responder(false)}
          >
            RECUSAR
          </Button>
        </Botoes>
        <span className="text-sm text-[rgb(var(--tinta-rgb)/0.65)]">
          Ao aceitar, as próximas sessões aparecem na sua agenda.
        </span>
      </>
    )
  } else {
    acoes = <ParaOutraPessoa nick={card.invitee.nick} />
  }

  return (
    <Cartao
      imagem={campaign.bannerUrl ?? campaign.coverUrl}
      titulo={
        <div className="flex flex-col gap-2.5">
          <TituloDaPagina className="[&_h1]:break-words lg:[&_h1]:text-[34px] lg:[&_h1]:leading-[44px]">
            {campaign.name}
          </TituloDaPagina>
          <div className="flex flex-wrap gap-2">
            <Etiqueta>{siglaDoSistema(campaign.system)}</Etiqueta>
            <Etiqueta tom="mestre">MESTRE: {gm.name.toUpperCase()}</Etiqueta>
          </div>
        </div>
      }
    >
      {campaign.description && (
        <p className="m-0 leading-[26px] whitespace-pre-line text-[rgb(var(--tinta-rgb)/0.78)]">
          {campaign.description}
        </p>
      )}
      {nomes.length > 0 && mesa}
      <span className="text-sm text-[rgb(var(--tinta-rgb)/0.65)] tabular-nums">
        Convite enviado por {card.invitedBy.name} para{' '}
        <b className="text-tinta">@{card.invitee.nick}</b> · {quandoFoi(card.createdAt)}
      </span>
      {acoes}
    </Cartao>
  )
}

function ParaOutraPessoa({ nick }: { nick: string }) {
  return (
    <>
      <Resposta
        tom="neutro"
        icone={<Info aria-hidden="true" size={18} />}
        titulo="Este convite é para outra pessoa."
      >
        Só @{nick} pode aceitar ou recusar. Se for você, entre com essa conta.
      </Resposta>
      <VoltarParaCampanhas />
    </>
  )
}

const TituloSimples = () => (
  <TituloDaPagina className="lg:[&_h1]:text-[34px] lg:[&_h1]:leading-[44px]">
    Convite para campanha
  </TituloDaPagina>
)

export function ConvitePage() {
  const { id = '' } = useParams()
  const { status } = useUsuario()
  const { pathname } = useLocation()
  const card = useCardDoConvite(id, status === 'logado')

  let conteudo: ReactNode = null
  if (status === 'anonimo') {
    conteudo = (
      <Cartao imagem={null} titulo={<TituloSimples />}>
        <Resposta
          tom="azul"
          icone={<LogIn aria-hidden="true" size={18} strokeWidth={1.8} />}
          titulo="Entre para responder."
        >
          Depois do login você volta direto para este convite.
        </Resposta>
        <Botoes>
          <Button asChild>
            <Link to={linkDeLogin(pathname)}>ENTRAR</Link>
          </Button>
          <Button asChild>
            <Link to={linkDeCadastro(pathname)}>CRIAR CONTA</Link>
          </Button>
        </Botoes>
      </Cartao>
    )
  } else if (card.isError) {
    conteudo =
      isApiError(card.error) && card.error.status === 404 ? (
        <EstadoVazio
          titulo="Convite não encontrado"
          texto="Este convite não existe mais. Ele pode ter sido apagado junto com a campanha."
          acoes={
            <Button asChild>
              <Link to="/campanhas">VOLTAR PARA CAMPANHAS</Link>
            </Button>
          }
        />
      ) : (
        <p className="m-0 rounded-[18px] border bg-papiro px-5 py-4 text-muted-foreground">
          Não foi possível carregar o convite. Tente de novo.
        </p>
      )
  } else if (card.data) {
    conteudo = ehCardCompleto(card.data) ? (
      <ConviteCompleto card={card.data} />
    ) : (
      <Cartao imagem={null} titulo={<TituloSimples />}>
        <ParaOutraPessoa nick={card.data.invitee.nick} />
      </Cartao>
    )
  }

  return (
    <Pagina>
      <Link
        to="/campanhas"
        className="mb-6 inline-flex items-center gap-1.5 text-muted-foreground no-underline hover:text-azul-escuro"
      >
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={1.8} /> Campanhas
      </Link>
      {conteudo}
    </Pagina>
  )
}
