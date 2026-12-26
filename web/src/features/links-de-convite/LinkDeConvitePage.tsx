import { useQueryClient } from '@tanstack/react-query'
import { Check, Info, LogIn, UserPlus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { CartaoForaDoAr } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { Etiqueta } from '@/features/campanhas/comum'
import { Botoes, Cartao, Resposta } from '@/features/campanhas/convite/CartaoDoConvite'
import { siglaDoSistema } from '@/features/campanhas/textos'
import { chaveDasCampanhas } from '@/lib/api/campanhas'
import {
  aceitarLink,
  chaveDoConviteDoLink,
  useConviteDoLink,
  type ConviteDoLink,
} from '@/lib/api/linksDeConvite'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { chaveDaTaberna } from '@/lib/api/taberna'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { avisar } from '@/lib/avisos'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'

const Titulo = ({ children }: { children: ReactNode }) => (
  <TituloDaPagina className="[&_h1]:break-words lg:[&_h1]:text-[34px] lg:[&_h1]:leading-[44px]">
    {children}
  </TituloDaPagina>
)

/** Sem login: o convite só aparece para quem tem conta; depois de entrar, a pessoa volta para cá. */
function PrecisaDeConta({ caminho }: { caminho: string }) {
  return (
    <Cartao imagem={null} selo="CONVITE" titulo={<Titulo>Você recebeu um convite</Titulo>}>
      <Resposta
        tom="azul"
        icone={<LogIn aria-hidden="true" size={18} strokeWidth={1.8} />}
        titulo="Entre na sua conta para ver o convite."
      >
        Se ainda não tem, crie uma: é grátis, e você volta direto para cá.
      </Resposta>
      <Botoes>
        <Button asChild>
          <Link to={linkDeCadastro(caminho)}>CRIAR CONTA</Link>
        </Button>
        <Button asChild>
          <Link to={linkDeLogin(caminho)}>ENTRAR</Link>
        </Button>
      </Botoes>
    </Cartao>
  )
}

/** Por que não há o que confirmar (acabou de entrar, já estava dentro ou o link é da própria pessoa). */
function textoDaSituacao({ type, status, person }: ConviteDoLink, entrou: boolean) {
  const campanha = type === 'campaign'
  if (status === 'own') {
    return ['Este link é seu.', 'Copie e mande para quem você quer convidar.']
  }
  if (entrou) {
    return campanha
      ? ['Você entrou na campanha!', 'O mestre foi avisado.']
      : [`Agora você e ${person.name} são amigos!`, 'A conexão já está na sua Taberna.']
  }
  return campanha
    ? ['Você já está nesta campanha.', 'Ela está na sua grade.']
    : ['Vocês já são amigos.', 'A conexão está na sua Taberna.']
}

function Convite({ codigo, convite }: { codigo: string; convite: ConviteDoLink }) {
  const queryClient = useQueryClient()
  const [enviando, setEnviando] = useState(false)
  const [entrou, setEntrou] = useState(false)
  const { campaign, person } = convite

  const confirmar = async () => {
    setEnviando(true)
    try {
      await aceitarLink(codigo)
      setEntrou(true)
      void queryClient.invalidateQueries({
        queryKey: campaign ? chaveDasCampanhas : chaveDaTaberna,
      })
    } catch (erro) {
      avisar(
        isApiError(erro) && erro.problem.detail
          ? erro.problem.detail
          : 'Não foi possível aceitar o convite. Tente de novo.',
        'erro',
      )
      void queryClient.invalidateQueries({ queryKey: chaveDoConviteDoLink(codigo) })
    } finally {
      setEnviando(false)
    }
  }

  let acoes: ReactNode
  if (convite.status === 'open' && !entrou) {
    acoes = (
      <>
        <Botoes>
          <Button type="button" disabled={enviando} onClick={() => void confirmar()}>
            {campaign ? (
              <Check aria-hidden="true" size={18} strokeWidth={1.8} />
            ) : (
              <UserPlus aria-hidden="true" size={18} strokeWidth={1.8} />
            )}
            {campaign ? 'ENTRAR NA CAMPANHA' : 'ACEITAR AMIZADE'}
          </Button>
        </Botoes>
        {campaign && (
          <span className="text-sm text-[rgb(var(--tinta-rgb)/0.65)]">
            Você entra como jogador na hora. Os outros da mesa veem o seu nome e o seu nick.
          </span>
        )}
      </>
    )
  } else {
    const [titulo, texto] = textoDaSituacao(convite, entrou)
    acoes = (
      <>
        <Resposta
          tom={entrou ? 'azul' : 'neutro'}
          icone={
            entrou ? (
              <Check aria-hidden="true" size={18} strokeWidth={2} />
            ) : (
              <Info aria-hidden="true" size={18} />
            )
          }
          titulo={titulo}
        >
          {texto}
        </Resposta>
        <Botoes>
          <Button asChild>
            {campaign ? (
              <Link to={`/campanhas/${campaign.id}`}>ABRIR CAMPANHA</Link>
            ) : convite.status === 'own' ? (
              <Link to="/taberna">IR PARA A TABERNA</Link>
            ) : (
              <Link to={linkDoPerfil(person.nick)}>VER PERFIL</Link>
            )}
          </Button>
        </Botoes>
      </>
    )
  }

  if (!campaign) {
    return (
      <Cartao
        imagem={null}
        selo="CONVITE DE AMIZADE"
        titulo={
          <div className="flex min-w-0 items-center gap-4">
            <LinkDaPessoa foto nick={person.nick}>
              <Avatar
                nome={person.name}
                url={person.avatarUrl}
                className="size-[72px] flex-none border-[3px] border-papiro text-xl font-bold"
              />
            </LinkDaPessoa>
            <div className="min-w-0">
              <Titulo>
                <LinkDaPessoa nick={person.nick}>{person.name}</LinkDaPessoa>
              </Titulo>
              <span className="text-muted-foreground">@{person.nick}</span>
            </div>
          </div>
        }
      >
        <p className="m-0 leading-[26px] text-[rgb(var(--tinta-rgb)/0.78)]">
          {convite.status === 'own'
            ? 'É assim que as pessoas veem o seu convite.'
            : 'Amigos podem se convidar para campanhas e se encontram na Taberna.'}
        </p>
        {acoes}
      </Cartao>
    )
  }

  const jogadores = convite.playerCount ?? 0
  return (
    <Cartao
      imagem={campaign.bannerUrl ?? campaign.coverUrl}
      titulo={
        <div className="flex flex-col gap-2.5">
          <Titulo>{campaign.name}</Titulo>
          <div className="flex flex-wrap gap-2">
            <Etiqueta>{siglaDoSistema(campaign.system)}</Etiqueta>
            <Etiqueta tom="mestre">MESTRE: {person.name.toUpperCase()}</Etiqueta>
          </div>
        </div>
      }
    >
      {campaign.description && (
        <p className="m-0 leading-[26px] whitespace-pre-line text-[rgb(var(--tinta-rgb)/0.78)]">
          {campaign.description}
        </p>
      )}
      {convite.status === 'open' && !entrou && (
        <span className="text-[15px] text-muted-foreground">
          {jogadores === 0
            ? 'Ninguém na mesa ainda, só o mestre.'
            : jogadores === 1
              ? '1 jogador na mesa, além do mestre.'
              : `${jogadores} jogadores na mesa, além do mestre.`}
        </span>
      )}
      {acoes}
    </Cartao>
  )
}

/** O que abre um link de convite (`/convite/:codigo`), de amizade ou de campanha. */
export function LinkDeConvitePage() {
  const { codigo = '' } = useParams()
  const { status } = useUsuario()
  const { pathname } = useLocation()
  const convite = useConviteDoLink(codigo, status === 'logado')

  const queda = useErroDeQueda(convite.error)

  let conteudo: ReactNode = <CartaoForaDoAr />
  if (status === 'anonimo') {
    conteudo = <PrecisaDeConta caminho={pathname} />
  } else if (convite.data) {
    conteudo = <Convite key={codigo} codigo={codigo} convite={convite.data} />
  } else if (convite.isError && !queda) {
    const invalido = isApiError(convite.error) && convite.error.status === 404
    conteudo = (
      <EstadoVazio
        titulo={invalido ? 'Este link não vale mais' : 'Não foi possível abrir o convite'}
        texto={
          invalido
            ? 'O link venceu ou foi desativado. Peça um novo para quem te convidou.'
            : 'Tente de novo em instantes.'
        }
        acoes={
          <Button asChild>
            <Link to="/">IR PARA O INÍCIO</Link>
          </Button>
        }
      />
    )
  }

  return <Pagina>{conteudo}</Pagina>
}
