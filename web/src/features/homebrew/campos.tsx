import { AreaDeTexto, Campo, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import type { PropsDosCampos } from './tipos'

/** As peças dos formulários do Homebrew, iguais em todos os sistemas. */

/** Duas ou três colunas no PC, uma no celular. */
export function Linha({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-4 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">{children}</div>
  )
}

/** O título de uma escolha (as pílulas têm o próprio nome para leitores de tela). */
export function Rotulado({
  titulo,
  dica,
  erro,
  children,
}: {
  titulo: string
  dica?: string
  erro?: string
  children: React.ReactNode
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <span className="font-semibold">{titulo}</span>
      {dica && <span className="text-[15px] leading-5 text-muted-foreground">{dica}</span>}
      {children}
      {erro && (
        <span role="alert" className="text-[15px] leading-5 text-vinho">
          {erro}
        </span>
      )}
    </div>
  )
}

/** Os campos de `F` que são texto. */
type CampoDeTexto<F> = { [K in keyof F]: F[K] extends string ? K : never }[keyof F] & string

interface PropsDoTexto<F> {
  p: PropsDosCampos<F>
  campo: CampoDeTexto<F>
  rotulo: string
  exemplo?: string
  maximo: number
  mensagem?: string
}

export function CampoDeLinha<F>({
  p: { id, f, mudar, erros },
  campo,
  rotulo,
  exemplo,
  maximo,
  mensagem,
  teclado,
}: PropsDoTexto<F> & { teclado?: 'numeric' | 'decimal' }) {
  return (
    <Campo id={`${id}-${campo}`} rotulo={rotulo} erro={erros[campo]} mensagem={mensagem}>
      <Entrada
        id={`${id}-${campo}`}
        inputMode={teclado}
        value={f[campo] as string}
        maxLength={maximo}
        invalido={!!erros[campo]}
        placeholder={exemplo}
        onChange={(e) => mudar({ [campo]: e.target.value } as Partial<F>)}
      />
    </Campo>
  )
}

export function CampoLongo<F>({
  p: { id, f, mudar, erros },
  campo,
  rotulo,
  exemplo,
  maximo,
  mensagem,
}: PropsDoTexto<F>) {
  return (
    <Campo id={`${id}-${campo}`} rotulo={rotulo} erro={erros[campo]} mensagem={mensagem}>
      <AreaDeTexto
        id={`${id}-${campo}`}
        value={f[campo] as string}
        maxLength={maximo}
        invalido={!!erros[campo]}
        placeholder={exemplo}
        onChange={(e) => mudar({ [campo]: e.target.value } as Partial<F>)}
      />
    </Campo>
  )
}

export function SimOuNao({
  titulo,
  dica,
  valor,
  aoMudar,
}: {
  titulo: string
  dica?: string
  valor: boolean
  aoMudar: (v: boolean) => void
}) {
  return (
    <Rotulado titulo={titulo} dica={dica}>
      <Escolha
        rotulo={titulo}
        valor={valor ? 'sim' : 'nao'}
        opcoes={[
          { valor: 'sim', rotulo: 'Sim' },
          { valor: 'nao', rotulo: 'Não' },
        ]}
        aoMudar={(v) => aoMudar(v === 'sim')}
      />
    </Rotulado>
  )
}

/** Marcar uma ou mais opções (atributos, resistências). */
export function Marcar<T extends string>({
  rotulo,
  opcoes,
  valores,
  maximo,
  aoMudar,
}: {
  rotulo: string
  opcoes: { valor: T; rotulo: string }[]
  valores: T[]
  maximo?: number
  aoMudar: (v: T[]) => void
}) {
  return (
    <div className="bj-chips" role="group" aria-label={rotulo}>
      {opcoes.map((o) => {
        const marcada = valores.includes(o.valor)
        return (
          <button
            key={o.valor}
            type="button"
            className="bj-chip"
            aria-pressed={marcada}
            disabled={!marcada && maximo !== undefined && valores.length >= maximo}
            onClick={() =>
              aoMudar(marcada ? valores.filter((v) => v !== o.valor) : [...valores, o.valor])
            }
          >
            {o.rotulo}
          </button>
        )
      })}
    </div>
  )
}
