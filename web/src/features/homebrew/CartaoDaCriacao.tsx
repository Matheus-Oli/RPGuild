import { Ellipsis, Eye, EyeOff, Gift, Pencil, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { MenuSuspenso } from '@/features/fichas/MenuSuspenso'
import type { Criacao } from '@/lib/api/homebrew'
import type { TipoDoSistema } from './tipos'

/** Uma criação da lista. O jogador só lê; o mestre libera, dá, edita e apaga. */
export function CartaoDaCriacao({
  criacao: c,
  tipo,
  acoes,
}: {
  criacao: Criacao
  tipo: TipoDoSistema
  acoes?: {
    liberar: () => Promise<void>
    dar: () => void
    editar: () => void
    apagar: () => void
  }
}) {
  const botao = useRef<HTMLButtonElement>(null)
  const [menu, setMenu] = useState(false)
  const [mudando, setMudando] = useState(false)
  const { numeros, texto } = tipo.resumir(c)

  /** O item do menu some ao ser escolhido: o foco volta para o ⋯, e o modal o devolve para lá. */
  const escolher = (acao: () => void) => () => {
    setMenu(false)
    botao.current?.focus()
    acao()
  }

  return (
    <li className="hb-cartao">
      <div className="hb-topo">
        <span className="hb-nome">{c.name}</span>
        {acoes && (
          <span className="relative flex-none">
            <button
              ref={botao}
              type="button"
              className="fx-mais"
              aria-label={`Opções de ${c.name}`}
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu((m) => !m)}
            >
              <Ellipsis aria-hidden="true" size={18} strokeWidth={2} />
            </button>
            <MenuSuspenso
              aberto={menu}
              onFechar={() => setMenu(false)}
              aDireita
              rotulo={`Opções de ${c.name}`}
            >
              <button type="button" role="menuitem" onClick={escolher(acoes.editar)}>
                <Pencil aria-hidden="true" size={16} strokeWidth={1.8} /> Editar
              </button>
              <button
                type="button"
                role="menuitem"
                className="perigo"
                onClick={escolher(acoes.apagar)}
              >
                <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> Apagar
              </button>
            </MenuSuspenso>
          </span>
        )}
      </div>
      {numeros.length > 0 && (
        <span className="mm-ramos">
          {numeros.map((n) => (
            <span key={n} className="hb-numero">
              {n}
            </span>
          ))}
        </span>
      )}
      {texto && <p className="hb-texto">{texto}</p>}
      {acoes && (
        <div className="hb-pe">
          <span className="hb-estado">
            {c.visible ? (
              <Eye aria-hidden="true" size={15} strokeWidth={1.8} />
            ) : (
              <EyeOff aria-hidden="true" size={15} strokeWidth={1.8} />
            )}
            {c.visible ? 'Os jogadores veem' : 'Só você vê'}
          </span>
          <span className="flex flex-wrap gap-2">
            {!tipo.soNaCriacao && (
              <Button type="button" size="linha" onClick={acoes.dar}>
                <Gift aria-hidden="true" size={14} strokeWidth={1.8} /> DAR PARA…
              </Button>
            )}
            <Button
              type="button"
              size="linha"
              disabled={mudando}
              onClick={() => {
                setMudando(true)
                void acoes.liberar().finally(() => setMudando(false))
              }}
            >
              {c.visible ? 'ESCONDER' : 'LIBERAR'}
            </Button>
          </span>
        </div>
      )}
    </li>
  )
}
