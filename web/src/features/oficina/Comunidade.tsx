import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { CampoDeBusca } from '@/features/campanhas/pagina/Abas'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { tiposDoSistema } from '@/features/homebrew/sistemas'
import { useDenunciar } from '@/features/moderacao/useDenunciar'
import type { TipoDeCriacao } from '@/lib/api/homebrew'
import { comoCriacao, useComunidade } from '@/lib/api/oficina'
import { Autoria } from './Autoria'
import { BotaoSalvar, Salvamentos } from './BotaoSalvar'
import { nomeDoSistema, SISTEMAS_DA_OFICINA, tipoDoItem } from './filtros'

const TODOS = 'todos'

/** O que todo mundo deixou público, para achar, salvar e levar para as campanhas. */
export function Comunidade() {
  const [digitada, setDigitada] = useState('')
  const [search, setSearch] = useState('')
  const [deQuem, setDeQuem] = useState<'todos' | 'amigos'>('todos')
  const [ordem, setOrdem] = useState<'novas' | 'salvas'>('novas')
  const [sistema, setSistema] = useState(TODOS)
  const [tipo, setTipo] = useState<TipoDeCriacao | typeof TODOS>(TODOS)

  const { menuDe, modalDeDenuncia } = useDenunciar()

  useEffect(() => {
    const t = window.setTimeout(() => setSearch(digitada.trim()), 300)
    return () => window.clearTimeout(t)
  }, [digitada])

  const { data, isPending, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } =
    useComunidade({
      system: sistema === TODOS ? null : sistema,
      type: tipo === TODOS ? null : tipo,
      search,
      soDeAmigos: deQuem === 'amigos',
      maisSalvas: ordem === 'salvas',
    })
  // Entre uma página e outra a lista pode andar: a mesma criação não aparece duas vezes.
  const itens = [
    ...new Map(data?.pages.flatMap((p) => p.items.map((i) => [i.id, i] as const))).values(),
  ]
  const filtrando = !!search || sistema !== TODOS

  return (
    <>
      <div className="flex flex-col gap-3">
        <CampoDeBusca
          id="of-busca"
          rotulo="Buscar na comunidade"
          placeholder="Nome da criação ou de quem fez"
          valor={digitada}
          onMudar={setDigitada}
          className="w-full max-w-[420px] flex-none"
        />
        <div className="flex flex-wrap gap-x-6 gap-y-3">
          <Pilulas
            rotulo="De quem"
            opcoes={[
              { id: 'todos', rotulo: 'Todo mundo' },
              { id: 'amigos', rotulo: 'Amigos' },
            ]}
            valor={deQuem}
            aoMudar={setDeQuem}
          />
          <Pilulas
            rotulo="Ordem"
            opcoes={[
              { id: 'novas', rotulo: 'Mais novas' },
              { id: 'salvas', rotulo: 'Mais salvas' },
            ]}
            valor={ordem}
            aoMudar={setOrdem}
          />
        </div>
        <Pilulas
          rotulo="Sistema"
          opcoes={[
            { id: TODOS, rotulo: 'Todos os sistemas' },
            ...SISTEMAS_DA_OFICINA.map((s) => ({ id: s, rotulo: nomeDoSistema(s) })),
          ]}
          valor={sistema}
          aoMudar={(s) => {
            setSistema(s)
            setTipo(TODOS)
          }}
        />
        {sistema !== TODOS && (
          <Pilulas
            rotulo="Tipo de criação"
            opcoes={[
              { id: TODOS, rotulo: 'Tudo' },
              ...tiposDoSistema(sistema).map((t) => ({ id: t.tipo, rotulo: t.textos.plural })),
            ]}
            valor={tipo}
            aoMudar={setTipo}
          />
        )}
      </div>
      {isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {isError && !data && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar a comunidade.{' '}
          <button type="button" className="bj-link" onClick={() => void refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {data && !itens.length && (
        <p className="m-0 text-muted-foreground">
          {filtrando
            ? 'Nada encontrado com esses filtros.'
            : deQuem === 'amigos'
              ? 'Nenhum amigo seu publicou uma criação ainda.'
              : 'Ninguém publicou nada ainda. Deixe uma criação sua pública e ela aparece aqui.'}
        </p>
      )}
      <ul className="mm-lista">
        {itens.map((i) => {
          const daqui = tipoDoItem(i)
          return (
            daqui && (
              <CartaoDaCriacao
                key={i.id}
                ver="abrir"
                criacao={comoCriacao(i)}
                tipo={daqui}
                subtitulo={<Autoria item={i} />}
                menu={menuDe(i)}
              >
                {i.isMine ? <Salvamentos n={i.saves} /> : <BotaoSalvar item={i} />}
              </CartaoDaCriacao>
            )
          )
        })}
      </ul>
      {hasNextPage && (
        <Button
          type="button"
          className="self-center"
          disabled={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {isFetchingNextPage ? 'CARREGANDO…' : 'MOSTRAR MAIS'}
        </Button>
      )}
      {modalDeDenuncia}
    </>
  )
}
