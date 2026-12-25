import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { chaveDaCampanha, type Pessoa } from '@/lib/api/campanhas'
import { ERRO_DE_CONEXAO } from '@/lib/api/formulario'
import { isApiError } from '@/lib/api/problem'
import {
  chaveDosPedidosDeSaida,
  previaDaRemocao,
  removerJogador,
  type DestinoDaFicha,
  type DestinoDosDocumentos,
  type PreviaDaRemocao,
} from '@/lib/api/saida'
import { avisar } from '@/lib/avisos'

interface ModalRemocaoProps {
  campanhaId: string
  /** Quem vai ser removido. O último fica na tela enquanto o modal fecha. */
  jogador: Pessoa | null
  aberto: boolean
  onFechar: () => void
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

interface DecisoesProps {
  previa: PreviaDaRemocao
  enviando: boolean
  erro: string | null
  onCancelar: () => void
  onConcluir: (fichas: Record<string, DestinoDaFicha>, documentos: DestinoDosDocumentos) => void
}

/** As escolhas do mestre; um formulário novo a cada prévia (o 409 abre a prévia de novo). */
function Decisoes({ previa, enviando, erro, onCancelar, onConcluir }: DecisoesProps) {
  const [fichas, setFichas] = useState<Record<string, DestinoDaFicha>>(() =>
    Object.fromEntries(previa.characters.map((f) => [f.id, 'npc' as const])),
  )
  const [documentos, setDocumentos] = useState<DestinoDosDocumentos>('transfer')

  return (
    <form
      className="flex flex-col gap-3.5"
      onSubmit={(e) => {
        e.preventDefault()
        onConcluir(fichas, documentos)
      }}
    >
      <p className="m-0 text-muted-foreground">
        Decida o que fica com a mesa. Se fechar agora, nada é salvo
        {previa.pendingLeaveRequest ? ' e o pedido continua pendente' : ''}.
      </p>

      <span className="font-semibold">Fichas</span>
      {previa.characters.length === 0 ? (
        <span className="text-[15px] text-muted-foreground">
          {previa.player.name} não tem fichas nesta campanha.
        </span>
      ) : (
        <div>
          {previa.characters.map((f) => (
            <fieldset
              key={f.id}
              className="m-0 flex min-w-0 flex-wrap items-center justify-between gap-2.5 border-0 border-b border-[rgb(var(--tinta-rgb)/0.16)] p-0 py-3"
            >
              <legend className="sr-only">Destino da ficha {f.name}</legend>
              <span className="min-w-0 font-semibold break-words">{f.name}</span>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name={`ficha-${f.id}`}
                    className="accent-azul-escuro"
                    checked={fichas[f.id] === 'npc'}
                    onChange={() => setFichas((s) => ({ ...s, [f.id]: 'npc' }))}
                  />
                  {f.isReady ? 'Voltar para o mestre' : 'Virar NPC do mestre'}
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name={`ficha-${f.id}`}
                    className="accent-azul-escuro"
                    checked={fichas[f.id] === 'delete'}
                    onChange={() => setFichas((s) => ({ ...s, [f.id]: 'delete' }))}
                  />
                  Excluir
                </label>
              </div>
            </fieldset>
          ))}
        </div>
      )}

      <span className="font-semibold">Documentos ({previa.documents})</span>
      {previa.documents === 0 ? (
        <span className="text-[15px] text-muted-foreground">
          {previa.player.name} não tem documentos nesta campanha.
        </span>
      ) : (
        <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
          <legend className="sr-only">Destino dos documentos</legend>
          <label className="flex cursor-pointer items-start gap-2">
            <input
              type="radio"
              name="documentos"
              className="mt-1 accent-azul-escuro"
              checked={documentos === 'transfer'}
              onChange={() => setDocumentos('transfer')}
            />
            <span>Integrar à pasta “Documentos - ex player {previa.player.nick}” (privada)</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2">
            <input
              type="radio"
              name="documentos"
              className="mt-1 accent-azul-escuro"
              checked={documentos === 'delete'}
              onChange={() => setDocumentos('delete')}
            />
            <span>Excluir os documentos</span>
          </label>
        </fieldset>
      )}

      <span className="font-semibold">Sessões futuras</span>
      <span className="text-[15px] text-muted-foreground">
        {previa.upcomingSessions === 0
          ? `${previa.player.name} não está convidado para nenhuma sessão marcada.`
          : `${previa.player.name} sai do convite de ${plural(previa.upcomingSessions, 'sessão marcada', 'sessões marcadas')}.`}
      </span>

      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}

      <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
        <Button type="button" onClick={onCancelar} disabled={enviando}>
          CANCELAR
        </Button>
        <Button type="submit" variant="perigo" disabled={enviando}>
          {enviando ? 'REMOVENDO…' : 'CONCLUIR REMOÇÃO'}
        </Button>
      </div>
    </form>
  )
}

/**
 * O fluxo de remoção do jogador (o modal "Remover {nome}" do protótipo): busca a prévia, o mestre
 * decide o destino de cada ficha e dos documentos, e CONCLUIR REMOÇÃO grava. Fechar no meio não
 * salva nada.
 */
export function ModalRemocao({ campanhaId, jogador, aberto, onFechar }: ModalRemocaoProps) {
  const queryClient = useQueryClient()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const userId = jogador?.userId ?? ''
  const previa = useQuery({
    queryKey: [...chaveDaCampanha(campanhaId), 'remocao', userId],
    queryFn: () => previaDaRemocao(campanhaId, userId),
    enabled: aberto && !!userId,
    // A prévia vale só enquanto o modal está aberto: cada abertura busca de novo.
    staleTime: 0,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })

  const fechar = () => {
    if (enviando) return
    onFechar()
    setErro(null)
  }

  const atualizarTela = () => {
    void queryClient.invalidateQueries({ queryKey: chaveDaCampanha(campanhaId) })
    void queryClient.invalidateQueries({ queryKey: chaveDosPedidosDeSaida(campanhaId) })
  }

  const concluir = async (
    fichas: Record<string, DestinoDaFicha>,
    documentos: DestinoDosDocumentos,
  ) => {
    if (!jogador || !previa.data) return
    setErro(null)
    setEnviando(true)
    try {
      await removerJogador(campanhaId, jogador.userId, {
        characters: previa.data.characters.map((f) => ({ id: f.id, action: fichas[f.id] })),
        documents: documentos,
      })
      avisar(`${jogador.name} foi removido da campanha.`)
      onFechar()
    } catch (e) {
      if (isApiError(e) && e.status === 409) {
        // As fichas mudaram depois da prévia: avisa e abre a prévia de novo.
        setErro(
          `As fichas de ${jogador.name} mudaram desde que você abriu esta tela. Confira de novo e conclua a remoção.`,
        )
        void previa.refetch()
      } else if (isApiError(e) && e.status === 404) {
        setErro(`${jogador.name} não está mais na campanha.`)
      } else {
        setErro(
          isApiError(e)
            ? (e.problem.detail ?? e.problem.title ?? ERRO_DE_CONEXAO)
            : ERRO_DE_CONEXAO,
        )
      }
    } finally {
      setEnviando(false)
      atualizarTela()
    }
  }

  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="rm-titulo" className="max-w-[560px]">
      <AreaDeRolagem>
        <div className="relative flex flex-col p-7 max-lg:p-5">
          <div className="flex flex-col gap-3.5">
            <h2 id="rm-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
              Remover {jogador?.name}
            </h2>
            {previa.data ? (
              <Decisoes
                key={previa.dataUpdatedAt}
                previa={previa.data}
                enviando={enviando}
                erro={erro}
                onCancelar={fechar}
                onConcluir={(f, d) => void concluir(f, d)}
              />
            ) : (
              <>
                <p className="m-0 text-muted-foreground" role="status">
                  {previa.isError
                    ? 'Não foi possível carregar o que o jogador tem na campanha. Tente de novo.'
                    : 'Carregando o que o jogador tem na campanha…'}
                </p>
                {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
                <div className="flex justify-end gap-3">
                  {previa.isError && (
                    <Button type="button" onClick={() => void previa.refetch()}>
                      TENTAR DE NOVO
                    </Button>
                  )}
                  <Button type="button" onClick={fechar}>
                    CANCELAR
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
