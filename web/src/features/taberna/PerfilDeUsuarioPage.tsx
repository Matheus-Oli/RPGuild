import { ArrowLeft, Check, Swords, Tag } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { linkDaOficina } from '@/lib/api/oficina'
import { isApiError } from '@/lib/api/problem'
import { usePerfilDeUsuario } from '@/lib/api/usuarios'
import { mesEAno } from '@/lib/datas'
import { CartaoDoPerfil } from '@/features/contas/perfil/CartaoDoPerfil'
import { EstatisticasDeRolagem } from '@/features/contas/perfil/EstatisticasDeRolagem'
import { CartaoDaOficina } from '@/features/oficina/CartaoDaOficina'
import { BotaoDeMensagem } from '@/features/mensagens/BotaoDeMensagem'
import { ModalApelido } from '@/features/mensagens/ModalApelido'
import { BotaoDeAmizade } from './BotaoDeAmizade'
import { DadoEBandeja } from './DadoEBandeja'

/** Perfil de outro usuário (`/perfil/:nick`), aberto pelos membros da campanha ou pela Taberna. */
export function PerfilDeUsuarioPage() {
  const { nick = '' } = useParams()
  const navigate = useNavigate()
  const perfil = usePerfilDeUsuario(nick)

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
  const amigos = p.friendship.status === 'friends'

  return (
    <Pagina>
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-6 inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 font-semibold text-azul-escuro"
      >
        <ArrowLeft aria-hidden="true" size={16} strokeWidth={2} /> Voltar
      </button>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
        <section
          aria-label={`Perfil de ${p.name}`}
          className="flex min-w-0 flex-col rounded-[18px] border bg-papiro p-5 lg:p-7"
        >
          <CartaoDoPerfil
            pessoa={p}
            acoes={
              <div className="flex flex-col gap-2 pb-6">
                {amigos && <BotaoDeMensagem userId={p.userId} className="w-full" />}
                {amigos && <Apelido userId={p.userId} nick={p.nick} alias={p.friendship.alias} />}
                {amigos ? (
                  <span className="flex min-h-9 flex-wrap items-center justify-center gap-1.5 text-center font-semibold text-azul-escuro">
                    <Check aria-hidden="true" size={16} strokeWidth={2.4} />
                    {p.friendship.friendsSince
                      ? `Amigos desde ${mesEAno(p.friendship.friendsSince)}`
                      : 'Vocês são amigos'}
                  </span>
                ) : (
                  <BotaoDeAmizade nick={p.nick} amizade={p.friendship} className="h-11 w-full" />
                )}
              </div>
            }
          />
        </section>
        <div className="flex min-w-0 flex-col gap-5">
          <DadoEBandeja perfil={p} />
          <EstatisticasDeRolagem nick={p.nick} />
          {p.workshopCount > 0 && (
            <CartaoDaOficina
              texto={
                p.workshopCount === 1
                  ? '1 criação pública. Veja e salve para usar nas suas campanhas.'
                  : `${p.workshopCount} criações públicas. Veja e salve para usar nas suas campanhas.`
              }
              para={linkDaOficina(p.nick)}
              botao="VER OFICINA"
            />
          )}
          <section
            aria-labelledby="pu-campanhas"
            className="flex flex-col gap-3 rounded-[18px] border bg-papiro p-5 lg:p-6"
          >
            <h2 id="pu-campanhas" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
              Campanhas em comum
            </h2>
            {p.campaignsInCommon.length === 0 ? (
              <p className="m-0 text-muted-foreground">Vocês ainda não jogam juntos.</p>
            ) : (
              <ul className="m-0 grid list-none grid-cols-[minmax(0,1fr)] gap-2 p-0 md:grid-cols-2">
                {p.campaignsInCommon.map((c) => (
                  <li key={c.id} className="min-w-0">
                    <Link
                      to={`/campanhas/${c.id}`}
                      className="flex items-center gap-2.5 rounded-[12px] border px-4 py-3 font-semibold text-tinta no-underline hover:border-azul-escuro"
                    >
                      <Swords
                        aria-hidden="true"
                        size={17}
                        strokeWidth={1.8}
                        className="flex-none"
                      />
                      <span className="min-w-0 truncate">{c.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </Pagina>
  )
}

/** O apelido que dei a esse amigo, com o botão de dar ou mudar. */
function Apelido({ alias, ...amigo }: { userId: string; nick: string; alias: string | null }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className="ms-botao justify-center" onClick={() => setAberto(true)}>
        <Tag aria-hidden="true" size={17} strokeWidth={1.8} className="flex-none" />
        <span className="min-w-0 [overflow-wrap:anywhere]">
          {alias ? `Apelido: ${alias}` : 'Dar um apelido'}
        </span>
      </button>
      <ModalApelido amigo={amigo} aberto={aberto} aoFechar={() => setAberto(false)} />
    </>
  )
}
