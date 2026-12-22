import { ArrowLeft, Swords } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { isApiError } from '@/lib/api/problem'
import { usePerfilDeUsuario } from '@/lib/api/usuarios'
import { mesEAno } from '@/lib/datas'
import { useTextoQueCabe } from '@/features/fichas/componentes/useTextoQueCabe'
import { BotaoDeMensagem } from '@/features/mensagens/BotaoDeMensagem'
import { BotaoDeAmizade } from './BotaoDeAmizade'

/** Perfil de outro usuário (`/perfil/:nick`), aberto pelos membros da campanha ou pela Taberna. */
export function PerfilDeUsuarioPage() {
  const { nick = '' } = useParams()
  const navigate = useNavigate()
  const perfil = usePerfilDeUsuario(nick)
  const tituloRef = useTextoQueCabe<HTMLHeadingElement>(16)

  if (perfil.isPending) return <Pagina>{null}</Pagina>

  if (perfil.isError || !perfil.data) {
    const naoExiste = isApiError(perfil.error) && perfil.error.status === 404
    return (
      <Pagina>
        <EstadoVazio
          titulo={naoExiste ? 'Ninguém com esse nick' : 'Não foi possível abrir o perfil'}
          texto={
            naoExiste
              ? `Não encontramos @${nick}. A pessoa pode ter trocado de nick ou excluído a conta.`
              : 'Tente de novo em instantes.'
          }
          acoes={
            <Button asChild>
              <Link to="/taberna">IR PARA A TABERNA</Link>
            </Button>
          }
        />
      </Pagina>
    )
  }

  const p = perfil.data
  // O próprio perfil abre a tela de edição.
  if (p.friendship.status === 'self') return <Navigate to="/perfil" replace />

  return (
    <Pagina>
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 font-semibold text-azul-escuro"
      >
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={2} /> Voltar
      </button>

      <section className="mx-auto flex max-w-[760px] flex-col gap-8">
        <div className="flex flex-wrap items-center gap-5 border-b pb-7">
          <Avatar
            nome={p.name || p.nick}
            url={p.avatarUrl}
            className="size-24 border-[3px] border-papiro text-2xl shadow-[0_0_0_2px_var(--azul-escuro)]"
          />
          <div className="flex min-w-0 flex-auto flex-col gap-1">
            <h1
              ref={tituloRef}
              className="m-0 font-display text-[30px] leading-[1.2] font-bold break-words"
            >
              {p.name}
            </h1>
            <span className="text-lg text-muted-foreground">@{p.nick}</span>
            <span className="text-[15px] text-muted-foreground">
              No RPGuild desde {mesEAno(p.memberSince)}
              {p.friendship.status === 'friends' && p.friendship.friendsSince
                ? ` · amigos desde ${mesEAno(p.friendship.friendsSince)}`
                : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <BotaoDeAmizade nick={p.nick} amizade={p.friendship} className="self-center" />
            {p.friendship.status === 'friends' && <BotaoDeMensagem userId={p.userId} />}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <h2 className="m-0 font-display text-xl font-bold">Campanhas em comum</h2>
          {p.campaignsInCommon.length === 0 ? (
            <p className="m-0 text-muted-foreground">Vocês ainda não jogam juntos.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {p.campaignsInCommon.map((c) => (
                <li key={c.id}>
                  <Link
                    to={`/campanhas/${c.id}`}
                    className="flex items-center gap-2.5 rounded-[12px] border bg-papiro px-4 py-3 font-semibold text-tinta no-underline hover:border-azul-escuro"
                  >
                    <Swords aria-hidden="true" size={17} strokeWidth={1.8} className="flex-none" />
                    <span className="min-w-0 truncate">{c.name}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </Pagina>
  )
}
