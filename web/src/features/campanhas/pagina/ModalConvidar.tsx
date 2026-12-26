import { useQueryClient } from '@tanstack/react-query'
import { Check, Search, UserPlus, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { AvisoDoFormulario, Entrada } from '@/components/comum/Campos'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import {
  cancelarConvite,
  chaveDosConvitesDaCampanha,
  convidar,
  recusadosDoErro,
  textoDoMotivo,
  useConvitesDaCampanha,
  type ConviteEnviado,
  type Membro,
} from '@/lib/api/campanhas'
import { isApiError } from '@/lib/api/problem'
import { useAmigos } from '@/lib/api/taberna'
import { cn } from '@/lib/utils'
import { LinkDeConvite } from '@/features/links-de-convite/LinkDeConvite'
import { bateComABusca } from '../regras'

interface ModalConvidarProps {
  campanhaId: string
  membros: Membro[]
  aberto: boolean
  onFechar: () => void
}

function contagem(n: number): string {
  if (n === 0) return 'Nenhum convite enviado'
  return n === 1 ? '1 convite enviado' : `${n} convites enviados`
}

/** "Convidar para a mesa": os amigos da Taberna, com "Já na mesa" e "Convite enviado". */
export function ModalConvidar({ campanhaId, membros, aberto, onFechar }: ModalConvidarProps) {
  const queryClient = useQueryClient()
  const amigos = useAmigos()
  const convites = useConvitesDaCampanha(campanhaId, aberto)
  const [busca, setBusca] = useState('')
  const [ocupados, setOcupados] = useState<Set<string>>(() => new Set())
  const [erro, setErro] = useState<string | null>(null)

  const chave = chaveDosConvitesDaCampanha(campanhaId)
  const naMesa = new Set(membros.map((m) => m.userId))
  const enviados = new Map((convites.data ?? []).map((c) => [c.invitee.userId, c]))
  const lista = (amigos.data ?? []).filter((a) => bateComABusca(a, busca))

  const fechar = () => {
    onFechar()
    setBusca('')
    setErro(null)
  }

  const ocupar = (userId: string, sim: boolean) =>
    setOcupados((o) => {
      const novo = new Set(o)
      if (sim) novo.add(userId)
      else novo.delete(userId)
      return novo
    })

  const enviar = async (userId: string, nome: string) => {
    setErro(null)
    ocupar(userId, true)
    try {
      const criados = await convidar(campanhaId, [userId])
      queryClient.setQueryData<ConviteEnviado[]>(chave, (l) => [...criados, ...(l ?? [])])
    } catch (e) {
      const recusado = recusadosDoErro(e)[0]
      setErro(
        recusado
          ? `${nome} não foi convidado: ${textoDoMotivo(recusado.reason)}.`
          : isApiError(e) && e.problem.detail
            ? e.problem.detail
            : 'Não foi possível enviar o convite. Tente de novo.',
      )
    } finally {
      ocupar(userId, false)
      void queryClient.invalidateQueries({ queryKey: chave })
    }
  }

  const cancelar = async (convite: ConviteEnviado) => {
    setErro(null)
    ocupar(convite.invitee.userId, true)
    try {
      await cancelarConvite(convite.id)
      queryClient.setQueryData<ConviteEnviado[]>(chave, (l) =>
        (l ?? []).filter((c) => c.id !== convite.id),
      )
    } catch (e) {
      // 409: o convite já foi respondido; a lista nova mostra como ficou.
      if (!(isApiError(e) && e.status === 409)) {
        setErro('Não foi possível cancelar o convite. Tente de novo.')
      }
    } finally {
      ocupar(convite.invitee.userId, false)
      void queryClient.invalidateQueries({ queryKey: chave })
    }
  }

  return (
    <Modal
      aberto={aberto}
      onFechar={fechar}
      rotuloId="cx-titulo"
      className="max-w-[720px] lg:max-h-[min(720px,calc(100dvh-48px))]"
    >
      <div className="flex flex-none items-start justify-between gap-4 px-6 pt-[22px] max-lg:px-[18px]">
        <div className="flex flex-col gap-1">
          <h2 id="cx-titulo" className="m-0 font-cinzel text-2xl leading-[30px] font-bold">
            Convidar para a mesa
          </h2>
          <span className="text-[15px] leading-5 text-muted-foreground">
            Mande um link para qualquer pessoa ou convide as suas conexões da Taberna.
          </span>
        </div>
        <FecharModal
          onClick={fechar}
          className="static flex-none bg-[rgb(var(--papiro-escuro-rgb)/0.45)]"
        />
      </div>
      <div className="flex-none px-6 pt-4 pb-3 max-lg:px-[18px]">
        {aberto && <LinkDeConvite campanhaId={campanhaId} className="mb-4 border-b pb-4" />}
        <label htmlFor="cx-busca" className="sr-only">
          Buscar conexão
        </label>
        <div className="relative">
          <span className="absolute top-1/2 left-3.5 flex -translate-y-1/2 text-muted-foreground">
            <Search aria-hidden="true" size={18} strokeWidth={1.6} />
          </span>
          <Entrada
            id="cx-busca"
            type="search"
            autoComplete="off"
            placeholder="Escreva o nome do amigo"
            className="pl-[42px]"
            data-autofoco
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
          />
        </div>
        {erro && (
          <AvisoDoFormulario tipo="erro" className="mt-3">
            {erro}
          </AvisoDoFormulario>
        )}
      </div>
      <ul className="sem-barra cx-grade m-0 min-h-0 flex-auto list-none overflow-y-auto overscroll-contain px-6 pt-1 pb-4 max-lg:px-[18px]">
        {lista.map((a) => {
          const convite = enviados.get(a.userId)
          const ocupado = ocupados.has(a.userId)
          const jaNaMesa = naMesa.has(a.userId)
          return (
            <li
              key={a.userId}
              className={cn('cx-card', convite && 'enviado', jaNaMesa && 'na-mesa')}
            >
              <LinkDaPessoa foto nick={a.nick}>
                <Avatar
                  nome={a.name}
                  url={a.avatarUrl}
                  className="cx-card-av size-[72px] border-[3px] border-papiro text-xl font-bold"
                />
              </LinkDaPessoa>
              <span className="flex w-full min-w-0 flex-col items-center text-center leading-[21px]">
                <LinkDaPessoa
                  nick={a.nick}
                  className="max-w-full truncate font-bold"
                  title={a.name}
                >
                  {a.name}
                </LinkDaPessoa>
                <span className="max-w-full truncate text-[15px] text-muted-foreground">
                  @{a.nick}
                </span>
              </span>
              {jaNaMesa ? (
                <span className="inline-flex h-8 items-center rounded-full border border-[rgb(var(--tinta-rgb)/0.3)] px-3 text-sm text-muted-foreground">
                  Já na mesa
                </span>
              ) : convite ? (
                <span className="cx-ok inline-flex items-center gap-1">
                  <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[rgb(var(--azul-escuro-rgb)/0.12)] px-3 text-sm font-semibold text-azul-escuro">
                    <Check aria-hidden="true" size={15} strokeWidth={2} />
                    Enviado
                  </span>
                  <button
                    type="button"
                    aria-label={`Cancelar convite de ${a.name}`}
                    title="Cancelar convite"
                    disabled={ocupado}
                    onClick={() => void cancelar(convite)}
                    className="flex size-8 cursor-pointer items-center justify-center rounded-lg border-0 bg-transparent text-muted-foreground hover:bg-[rgb(var(--tinta-rgb)/0.08)] hover:text-vinho disabled:opacity-50"
                  >
                    <X aria-hidden="true" size={16} strokeWidth={1.8} />
                  </button>
                </span>
              ) : (
                <Button
                  type="button"
                  size="linha"
                  aria-label={`Convidar ${a.name}`}
                  disabled={ocupado || !convites.data}
                  onClick={() => void enviar(a.userId, a.name)}
                >
                  <UserPlus aria-hidden="true" size={15} strokeWidth={1.8} />
                  CONVIDAR
                </Button>
              )}
            </li>
          )
        })}
        {amigos.data && lista.length === 0 && (
          <li className="col-span-full flex flex-col items-center gap-2.5 px-4 py-8 text-center text-muted-foreground">
            <span className="font-semibold text-tinta">
              {busca.trim() ? `Nenhum amigo chamado “${busca.trim()}”` : 'Ninguém encontrado'}
            </span>
            <span className="text-[15px]">
              Para quem não é sua conexão, mande o link de convite.
            </span>
            <Link to="/taberna" className="font-semibold text-azul-escuro">
              Adicionar conexões na Taberna
            </Link>
          </li>
        )}
        {amigos.isError && !amigos.data && (
          <li className="col-span-full px-4 py-8 text-center text-muted-foreground">
            Não foi possível carregar as suas conexões. Tente de novo.
          </li>
        )}
      </ul>
      <div className="flex flex-none items-center justify-between gap-3 border-t border-[rgb(var(--tinta-rgb)/0.12)] px-6 py-3.5 max-lg:px-[18px]">
        <span className="text-[15px] text-muted-foreground tabular-nums">
          {convites.data ? contagem(convites.data.length) : ''}
        </span>
        <Button type="button" onClick={fechar}>
          CONCLUIR
        </Button>
      </div>
    </Modal>
  )
}
