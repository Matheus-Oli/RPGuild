import type { ReactNode } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { CartaoForaDoAr } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { useDenunciar } from '@/features/moderacao/useDenunciar'
import { useUsuario } from '@/lib/api/me'
import { comoCriacao, useItemDoLink, type ItemDaOficina } from '@/lib/api/oficina'
import { isApiError } from '@/lib/api/problem'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { linkDeCadastro, linkDeLogin } from '@/lib/rotas'
import { BotaoSalvar, Salvamentos } from './BotaoSalvar'
import { sistemaETipo, tipoDoItem } from './filtros'

function Item({ item }: { item: ItemDaOficina }) {
  const tipo = tipoDoItem(item)
  const { menuDe, modalDeDenuncia } = useDenunciar()
  if (!tipo) return null
  const { author } = item
  return (
    <div className="mx-auto flex max-w-[620px] flex-col gap-5">
      <Link
        to={linkDoPerfil(author.nick)}
        className="flex min-w-0 items-center gap-3 self-start text-tinta no-underline"
      >
        <Avatar nome={author.name} url={author.avatarUrl} className="size-11 flex-none text-sm" />
        <span className="flex min-w-0 flex-col leading-5">
          <span className="font-semibold [overflow-wrap:anywhere]">{author.name}</span>
          <span className="text-[15px] text-muted-foreground">@{author.nick}</span>
        </span>
      </Link>
      <CartaoDaCriacao
        como="section"
        ver="inteira"
        criacao={comoCriacao(item)}
        tipo={tipo}
        subtitulo={
          <>
            {sistemaETipo(item)}
            {item.isReported && ' · você denunciou'}
          </>
        }
        menu={menuDe(item)}
      >
        {item.isMine ? <Salvamentos n={item.saves} /> : <BotaoSalvar item={item} />}
      </CartaoDaCriacao>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 flex-[1_1_260px] text-[15px] leading-5 text-muted-foreground">
          {item.isMine
            ? 'Este link é seu. Quem abrir vê a criação assim, mesmo que ela seja privada.'
            : 'Salvando, você fica com uma cópia. Dá para levar para as campanhas em que você é mestre.'}
        </p>
        <Link
          to={item.isMine ? '/oficina' : '/oficina?aba=salvas'}
          className="font-semibold text-azul-escuro"
        >
          Minha oficina
        </Link>
      </div>
      {modalDeDenuncia}
    </div>
  )
}

/** O que abre o link de uma criação (`/oficina/item/:codigo`), pública ou privada. Exige conta. */
export function ItemDoLinkPage() {
  const { codigo = '' } = useParams()
  const { status } = useUsuario()
  const { pathname } = useLocation()
  const { data, error } = useItemDoLink(codigo, status === 'logado')
  const queda = useErroDeQueda(error)

  let conteudo: ReactNode = <CartaoForaDoAr />
  if (status === 'anonimo') {
    conteudo = (
      <EstadoVazio
        titulo="Entre para ver a criação"
        texto="Com a sua conta, você vê o que te mandaram e pode salvar para usar nas suas campanhas. Se ainda não tem, crie uma: é grátis, e você volta direto para cá."
        acoes={
          <>
            <Button asChild>
              <Link to={linkDeCadastro(pathname)}>CRIAR CONTA</Link>
            </Button>
            <Button asChild>
              <Link to={linkDeLogin(pathname)}>ENTRAR</Link>
            </Button>
          </>
        }
      />
    )
  } else if (data) {
    conteudo = <Item item={data} />
  } else if (error && !queda) {
    const naoExiste = isApiError(error) && error.status === 404
    conteudo = (
      <EstadoVazio
        titulo={naoExiste ? 'Esta criação não existe mais' : 'Não foi possível abrir a criação'}
        texto={
          naoExiste
            ? 'Ela foi apagada ou saiu do ar, ou o link está incompleto.'
            : 'Tente de novo em instantes.'
        }
        acoes={
          <Button asChild>
            <Link to="/oficina">MINHA OFICINA</Link>
          </Button>
        }
      />
    )
  }

  return <Pagina>{conteudo}</Pagina>
}
