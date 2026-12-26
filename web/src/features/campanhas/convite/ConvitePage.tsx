import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Check, Info, LogIn, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { CartaoForaDoAr } from '@/components/comum/ForaDoAr'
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
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { avisar } from '@/lib/avisos'
import { quandoFoi } from '@/lib/datas'
import { iniciais } from '@/lib/pessoas'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'
import { Etiqueta } from '../comum'
import { siglaDoSistema } from '../textos'
import { Botoes, Cartao, Resposta } from './CartaoDoConvite'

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

  const { members } = card
  const mesa = (
    <div className="flex items-center gap-3 rounded-[14px] bg-[rgb(var(--papiro-escuro-rgb)/0.35)] px-4 py-3.5 max-sm:flex-col max-sm:items-start">
      <div className="flex flex-none flex-wrap gap-y-1 pl-2 sm:max-w-[45%]">
        {members.map((m) => (
          <LinkDaPessoa
            key={m.userId}
            foto
            nick={m.nick}
            className="-ml-2 flex size-8 flex-none items-center justify-center overflow-hidden rounded-full border-2 border-papiro bg-papiro-escuro text-xs font-bold"
          >
            {m.avatarUrl ? (
              <img src={m.avatarUrl} alt="" className="size-full object-cover" />
            ) : (
              iniciais(m.name)
            )}
          </LinkDaPessoa>
        ))}
      </div>
      <span className="max-w-full min-w-0 text-[15px] leading-[21px] break-words text-muted-foreground">
        {members.map((m, i) => (
          <span key={m.userId}>
            <LinkDaPessoa nick={m.nick} className="font-bold text-tinta">
              {m.name}
            </LinkDaPessoa>
            {i < members.length - 2 ? ', ' : i === members.length - 2 ? ' e ' : ''}
          </span>
        ))}{' '}
        {members.length > 1 ? 'já estão na mesa.' : 'já está na mesa.'}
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
      {members.length > 0 && mesa}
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

  const queda = useErroDeQueda(card.error)

  let conteudo: ReactNode = <CartaoForaDoAr />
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
  } else if (card.isError && !queda) {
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
