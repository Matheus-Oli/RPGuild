import { Ellipsis, Eye, EyeOff, Gift, Pencil, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { MenuSuspenso } from '@/features/fichas/MenuSuspenso'
import { textoDosCustos } from '@/features/fichas/sistemas/coc/combate'
import { nomeDaOpcao, nomeDaPericia } from '@/features/fichas/sistemas/coc/criacao/estado'
import {
  armaDaCriacao,
  feiticoDaCriacao,
  itemDaCriacao,
  lerOcupacao,
  periciaDaCriacao,
} from '@/features/fichas/sistemas/coc/homebrew'
import type { OpcaoDePericia } from '@/features/fichas/sistemas/coc/ocupacoes'
import { NOME_DA_CARACTERISTICA, NOME_DO_GRUPO } from '@/features/fichas/sistemas/coc/textos'
import type { Criacao } from '@/lib/api/homebrew'

interface Resumo {
  /** Os números, cada um num quadrinho. */
  numeros: string[]
  texto?: string
}

/** O que o cartão mostra de cada tipo. */
function resumir(c: Criacao): Resumo {
  switch (c.type) {
    case 'weapon': {
      const a = armaDaCriacao(c)
      const extra = { full: ' + DX', half: ' + ½ DX', none: '' }[a.db]
      return {
        numeros: [
          nomeDaPericia(a.skill as OpcaoDePericia),
          `Dano ${a.damage}${extra}`,
          a.range && `Alcance ${a.range}`,
          `Usos ${a.attacks}`,
          a.capacity !== null && `Munição ${a.capacity}`,
          a.malfunction !== null && `Defeito ${a.malfunction}`,
          a.impale && 'Empala',
        ].filter((x) => typeof x === 'string' && x !== '') as string[],
        texto: a.notes,
      }
    }
    case 'spell': {
      const f = feiticoDaCriacao(c)
      return {
        numeros: [textoDosCustos(f) || 'Sem custo', f.castingTime].filter(Boolean),
        texto: [f.summary, f.notes].filter(Boolean).join('\n'),
      }
    }
    case 'skill': {
      const p = periciaDaCriacao(c)
      return {
        numeros: [`Base ${p.base}%`, ...(p.group === 'custom' ? [] : [NOME_DO_GRUPO[p.group]])],
      }
    }
    case 'item':
      return { numeros: [], texto: itemDaCriacao(c).notes }
    case 'occupation': {
      const o = lerOcupacao(c.data)
      const outras = o.points.oneOf.map((x) => NOME_DA_CARACTERISTICA[x].sigla).join(' ou ')
      const vagas = o.slots.filter((v) => v.options.length)
      const livres = o.slots.length - vagas.length
      const pericias = [
        ...vagas.map((v) => v.options.map(nomeDaOpcao).join(' ou ')),
        ...(livres ? [`${livres} à escolha`] : []),
      ]
      return {
        numeros: [
          `Crédito ${o.credit.min}–${o.credit.max}`,
          outras
            ? `EDU × 2 + ${o.points.oneOf.length > 1 ? `(${outras})` : outras} × 2`
            : 'EDU × 4',
        ],
        texto: [o.summary, `Perícias: ${pericias.join(', ')}.`].filter(Boolean).join('\n'),
      }
    }
  }
}

/** Uma criação da lista. O jogador só lê; o mestre libera, dá, edita e apaga. */
export function CartaoDaCriacao({
  criacao: c,
  acoes,
}: {
  criacao: Criacao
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
  const { numeros, texto } = resumir(c)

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
            {c.type !== 'occupation' && (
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
