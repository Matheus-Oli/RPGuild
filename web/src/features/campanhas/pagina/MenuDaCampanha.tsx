import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import { ancoraDaSecao, type IdDaSecao, type SecaoDoMenu } from './secoes'

interface MenuDaCampanhaProps {
  secoes: SecaoDoMenu[]
  atual: IdDaSecao
  irPara: (id: IdDaSecao) => void
  abrirTudo: () => void
  recolherTudo: () => void
}

/** Menu lateral "NESTA CAMPANHA" (no celular ele não aparece, como no protótipo). */
export function MenuDaCampanha({
  secoes,
  atual,
  irPara,
  abrirTudo,
  recolherTudo,
}: MenuDaCampanhaProps) {
  return (
    <nav aria-label="Seções da campanha" className="lat max-lg:hidden" data-tour="campanha-menu">
      <div className="flex flex-col gap-1">
        <span className="px-2.5 pb-1.5 text-[11px] font-semibold tracking-[0.18em] text-[rgb(18_18_18/0.6)]">
          NESTA CAMPANHA
        </span>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0">
          {secoes.map(({ id, titulo, icone: Icone }, i) => (
            <li key={id} style={{ '--i': i + 1 } as CSSProperties}>
              <a
                href={`#${ancoraDaSecao(id)}`}
                className={cn('lat-item', atual === id && 'ativo')}
                aria-current={atual === id ? 'location' : undefined}
                onClick={(e) => {
                  e.preventDefault()
                  irPara(id)
                }}
              >
                <span className="lat-ico">
                  <Icone aria-hidden="true" size={16} strokeWidth={1.6} />
                </span>
                <span>{titulo}</span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-2 flex gap-3 px-2.5">
          <button type="button" className="lat-mini" onClick={abrirTudo}>
            Abrir tudo
          </button>
          <button type="button" className="lat-mini" onClick={recolherTudo}>
            Recolher tudo
          </button>
        </div>
      </div>
    </nav>
  )
}
