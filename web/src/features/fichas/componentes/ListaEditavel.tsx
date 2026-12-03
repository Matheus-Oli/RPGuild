import { Trash2 } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { avisarComDesfazer } from '@/lib/avisos'
import { useEdicao } from './edicao'

interface Item {
  id: string
}

export interface AcoesDoItem<T> {
  mudar: (remendo: Partial<T>) => void
  remover: () => void
}

interface ListaEditavelProps<T extends Item> {
  itens: T[]
  /** Muda a lista a partir da mais nova (a lista vai inteira no PATCH). */
  aoMudar: (mudar: (atual: T[]) => T[]) => void
  /** Nome do item no aviso de exclusão. */
  nome: (item: T) => string
  children: (item: T, acoes: AcoesDoItem<T>) => ReactNode
  vazio?: ReactNode
}

/**
 * Lista da ficha (ataques, magias, itens...). Excluir tira o item na hora e mostra o aviso com
 * "Desfazer", que o põe de volta no mesmo lugar.
 */
export function ListaEditavel<T extends Item>({
  itens,
  aoMudar,
  nome,
  children,
  vazio,
}: ListaEditavelProps<T>) {
  if (!itens.length) return <>{vazio}</>
  return (
    <>
      {itens.map((item, indice) => (
        <Fragment key={item.id}>
          {children(item, {
            mudar: (remendo) =>
              aoMudar((l) => l.map((x) => (x.id === item.id ? { ...x, ...remendo } : x))),
            remover: () => {
              aoMudar((l) => l.filter((x) => x.id !== item.id))
              const titulo = nome(item).trim()
              avisarComDesfazer(titulo ? `“${titulo}” removido.` : 'Removido.', () =>
                aoMudar((l) =>
                  l.some((x) => x.id === item.id)
                    ? l
                    : [...l.slice(0, indice), item, ...l.slice(indice)],
                ),
              )
            },
          })}
        </Fragment>
      ))}
    </>
  )
}

/** A lixeirinha do fim da linha (some para quem só lê). */
export function BotaoRemover({ nome, onClick }: { nome: string; onClick: () => void }) {
  if (!useEdicao()) return null
  return (
    <button
      type="button"
      className="fx-tirar"
      aria-label={`Remover ${nome}`}
      title="Remover"
      onClick={onClick}
    >
      <Trash2 aria-hidden="true" size={15} strokeWidth={1.8} />
    </button>
  )
}
