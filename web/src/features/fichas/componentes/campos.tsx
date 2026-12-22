import { useState, type ComponentProps } from 'react'
import { cn } from '@/lib/utils'
import { useEdicao } from './edicao'
import { useTextoQueCabe } from './useTextoQueCabe'

function lerNumero(texto: string, decimal: boolean): number | null {
  const limpo = texto.trim().replace(/\s/g, '').replace('−', '-').replace(/^\+/, '')
  if (!limpo) return null
  const valor = decimal ? Number(limpo.replace(',', '.')) : Number(limpo)
  if (!Number.isFinite(valor)) return null
  if (!decimal && !Number.isInteger(valor)) return null
  return valor
}

const mostrarNumero = (valor: number, decimal: boolean) =>
  decimal ? String(valor).replace('.', ',') : String(valor)

interface CampoNumericoProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  valor: number
  aoMudar: (valor: number) => void
  rotulo: string
  min?: number
  max?: number
  /** Aceita casas decimais (o peso dos itens); os outros campos são só inteiros. */
  decimal?: boolean
}

/**
 * Número editável no próprio lugar. Só inteiros (ou decimais com `decimal`), dentro de
 * `min`/`max`; vazio ou inválido volta ao último valor válido. Salva ao sair do campo ou com Enter.
 */
export function CampoNumerico({
  valor,
  aoMudar,
  rotulo,
  min = -9999,
  max = 9999,
  decimal = false,
  className,
  ...props
}: CampoNumericoProps) {
  const editavel = useEdicao()
  const [rascunho, setRascunho] = useState<string | null>(null)
  const cabe = useTextoQueCabe<HTMLElement>()

  if (!editavel)
    return (
      <span ref={cabe} className={cn('ed ed-ro', className)} aria-label={rotulo}>
        {mostrarNumero(valor, decimal)}
      </span>
    )

  const confirmar = () => {
    if (rascunho === null) return
    const lido = lerNumero(rascunho, decimal)
    setRascunho(null)
    if (lido === null) return
    const novo = Math.min(max, Math.max(min, lido))
    if (novo !== valor) aoMudar(novo)
  }

  return (
    <input
      {...props}
      ref={cabe}
      className={cn('ed', className)}
      inputMode={decimal ? 'decimal' : 'numeric'}
      aria-label={rotulo}
      value={rascunho ?? mostrarNumero(valor, decimal)}
      onChange={(e) => setRascunho(e.target.value)}
      onFocus={(e) => e.target.select()}
      onBlur={confirmar}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
        if (e.key === 'Escape') setRascunho(null)
      }}
    />
  )
}

interface CampoDeTextoProps extends Omit<ComponentProps<'input'>, 'value' | 'onChange'> {
  valor: string
  aoMudar: (valor: string) => void
  rotulo: string
  /** O texto diminui para caber no campo (dano, alcance), em vez de ganhar reticências. */
  caber?: boolean
}

/** Texto editável no próprio lugar (salva sozinho enquanto digita). */
export function CampoDeTexto({
  valor,
  aoMudar,
  rotulo,
  caber = false,
  className,
  ...props
}: CampoDeTextoProps) {
  const editavel = useEdicao()
  const cabe = useTextoQueCabe<HTMLInputElement>()
  if (!editavel)
    return (
      <span className={cn('ed ed-ro', className)} aria-label={rotulo}>
        {valor || props.placeholder || ''}
      </span>
    )
  return (
    <input
      {...props}
      ref={caber ? cabe : undefined}
      className={cn('ed', className)}
      aria-label={rotulo}
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
      onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    />
  )
}

interface TextoLongoProps extends Omit<ComponentProps<'textarea'>, 'value' | 'onChange'> {
  valor: string
  aoMudar: (valor: string) => void
  rotulo: string
}

/** Texto de várias linhas que cresce com o conteúdo. */
export function TextoLongo({ valor, aoMudar, rotulo, className, ...props }: TextoLongoProps) {
  const editavel = useEdicao()
  if (!editavel)
    return (
      <p className={cn('ce ce-ro', className)} aria-label={rotulo}>
        {valor || '—'}
      </p>
    )
  return (
    <textarea
      {...props}
      className={cn('ce', className)}
      aria-label={rotulo}
      value={valor}
      onChange={(e) => aoMudar(e.target.value)}
    />
  )
}

/** O "+ Adicionar ..." tracejado do fim das listas (some para quem só lê). */
export function BotaoAdicionar({ children, onClick }: { children: string; onClick: () => void }) {
  if (!useEdicao()) return null
  return (
    <button type="button" className="fx-add fx-add-item" onClick={onClick}>
      + {children}
    </button>
  )
}

interface Opcao<T extends string> {
  id: T
  rotulo: string
}

/** Fileira de pílulas de escolha única (filtros, categorias). */
export function Pilulas<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
  desativadas = [],
}: {
  opcoes: readonly Opcao<T>[]
  valor: T
  aoMudar: (valor: T) => void
  rotulo: string
  desativadas?: T[]
}) {
  return (
    <div className="bj-chips" role="group" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          className="bj-chip"
          aria-pressed={valor === o.id}
          disabled={desativadas.includes(o.id)}
          onClick={() => aoMudar(o.id)}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

/** Abas em pílula (ex.: Personagem / Anotações). */
export function AbasDoCard<T extends string>({
  opcoes,
  valor,
  aoMudar,
  rotulo,
}: {
  opcoes: readonly Opcao<T>[]
  valor: T
  aoMudar: (valor: T) => void
  rotulo: string
}) {
  return (
    <div className="bj-abas" role="tablist" aria-label={rotulo}>
      {opcoes.map((o) => (
        <button
          key={o.id}
          type="button"
          role="tab"
          aria-selected={valor === o.id}
          onClick={() => aoMudar(o.id)}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}
