import { Link, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { useDenunciar } from '@/features/moderacao/useDenunciar'
import { comoCriacao, useOficinaDe } from '@/lib/api/oficina'
import { isApiError } from '@/lib/api/problem'
import { linkDoPerfil } from '@/lib/api/usuarios'
import { BotaoSalvar, Salvamentos } from './BotaoSalvar'
import { sistemaETipo, tipoDoItem, useFiltroDaLista } from './filtros'
import { Voltar } from './Voltar'

/** A oficina de alguém (`/perfil/:nick/oficina`): só o que a pessoa deixou público. */
export function OficinaDePage() {
  const { nick = '' } = useParams()
  const { data, isPending, error } = useOficinaDe(nick)
  const { pilulas, lista } = useFiltroDaLista(data ?? [])
  const { menuDe, modalDeDenuncia } = useDenunciar()

  if (isPending) return <Pagina>{null}</Pagina>
  if (!data?.length) {
    const naoExiste = isApiError(error) && error.status === 404
    return (
      <Pagina>
        <EstadoVazio
          titulo={
            data
              ? 'Nada publicado'
              : naoExiste
                ? 'Ninguém com esse nick'
                : 'Não foi possível abrir a oficina'
          }
          texto={
            data
              ? `@${nick} não tem nenhuma criação pública agora.`
              : naoExiste
                ? `Não encontramos @${nick}. A pessoa pode ter trocado de nick ou excluído a conta.`
                : 'Tente de novo em instantes.'
          }
          acoes={
            <Button asChild>
              <Link to={naoExiste ? '/taberna' : linkDoPerfil(nick)}>
                {naoExiste ? 'IR PARA A TABERNA' : 'VER PERFIL'}
              </Link>
            </Button>
          }
        />
      </Pagina>
    )
  }

  const autor = data[0].author
  return (
    <Pagina className="flex flex-col gap-5">
      <Voltar para={linkDoPerfil(autor.nick)}>Perfil de {autor.name}</Voltar>
      <div className="flex flex-col gap-1">
        <TituloDaPagina className="[&_h1]:[overflow-wrap:anywhere]">
          Oficina de {autor.name}
        </TituloDaPagina>
        <p className="m-0 text-muted-foreground">
          {data[0].isMine
            ? 'É assim que os outros veem as suas criações públicas.'
            : 'O que você salvar fica na sua oficina e pode ir para as suas campanhas.'}
        </p>
      </div>
      <div className="flex flex-col gap-3">{pilulas}</div>
      <ul className="mm-lista">
        {lista.map((i) => {
          const tipo = tipoDoItem(i)
          return (
            tipo && (
              <CartaoDaCriacao
                key={i.id}
                ver="abrir"
                criacao={comoCriacao(i)}
                tipo={tipo}
                subtitulo={
                  <>
                    {sistemaETipo(i)}
                    {i.isReported && ' · você denunciou'}
                  </>
                }
                menu={menuDe(i)}
              >
                {i.isMine ? <Salvamentos n={i.saves} /> : <BotaoSalvar item={i} />}
              </CartaoDaCriacao>
            )
          )
        })}
      </ul>
      {modalDeDenuncia}
    </Pagina>
  )
}
