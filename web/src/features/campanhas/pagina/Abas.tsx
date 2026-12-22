import { Search } from 'lucide-react'
import { Entrada } from '@/components/comum/Campos'
import { cn } from '@/lib/utils'

export interface AbaDaSecao<Id extends string> {
  id: Id
  rotulo: string
  /** O total da aba (o número ao lado do rótulo), quando se sabe. */
  contagem?: number
}

interface AbasProps<Id extends string> {
  rotulo: string
  abas: [AbaDaSecao<Id>, AbaDaSecao<Id>]
  atual: Id
  onTrocar: (id: Id) => void
}

/** As duas abas do protótipo, com a pílula azul que desliza de uma para a outra. */
export function Abas<Id extends string>({ rotulo, abas, atual, onTrocar }: AbasProps<Id>) {
  const posicao = atual === abas[1].id ? 100 : 0
  return (
    <div className="fx-abas" role="tablist" aria-label={rotulo}>
      <span
        className="fx-pilula"
        aria-hidden="true"
        style={{ transform: `translateX(${posicao}%)` }}
      />
      {abas.map((aba) => (
        <button
          key={aba.id}
          type="button"
          role="tab"
          className="fx-aba"
          aria-selected={atual === aba.id}
          onClick={() => onTrocar(aba.id)}
        >
          {aba.rotulo}
          {aba.contagem !== undefined && <span className="num">{aba.contagem}</span>}
        </button>
      ))}
    </div>
  )
}

interface CampoDeBuscaProps {
  id: string
  rotulo: string
  placeholder: string
  valor: string
  onMudar: (valor: string) => void
  /** Ajuste da largura quando o campo divide a linha com outra coisa. */
  className?: string
}

/** O campo "Filtrar por…" das seções (o ícone da lupa à esquerda). */
export function CampoDeBusca({
  id,
  rotulo,
  placeholder,
  valor,
  onMudar,
  className,
}: CampoDeBuscaProps) {
  return (
    <div
      className={cn(
        'relative min-w-[min(100%,290px)] flex-[0_1_320px] max-lg:flex-auto',
        className,
      )}
    >
      <label htmlFor={id} className="sr-only">
        {rotulo}
      </label>
      <span className="absolute top-1/2 left-3.5 flex -translate-y-1/2 text-muted-foreground">
        <Search aria-hidden="true" size={18} strokeWidth={1.6} />
      </span>
      <Entrada
        id={id}
        type="search"
        autoComplete="off"
        placeholder={placeholder}
        className="rounded-full pl-[42px]"
        value={valor}
        onChange={(e) => onMudar(e.target.value)}
      />
    </div>
  )
}
