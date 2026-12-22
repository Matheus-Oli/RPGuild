import { useState } from 'react'
import { TEXTO_MAXIMO } from '@/lib/api/mapasMentais'
import { cn } from '@/lib/utils'
import { useQuadro } from './contexto'

/** No celular, o Enter do teclado pula linha: não há Shift junto. */
const noToque = () => window.matchMedia('(pointer: coarse)').matches

function Caixa({
  id,
  texto,
  vezes,
  dica,
}: {
  id: string
  texto: string
  vezes: number
  dica: string
}) {
  const { editor } = useQuadro()
  const [rascunho, setRascunho] = useState(texto)
  return (
    <>
      <Espelho texto={rascunho || dica} vezes={vezes} />
      <textarea
        className="mm-escrever nodrag nopan nowheel nokey"
        aria-label="Texto do item"
        rows={1}
        autoFocus
        maxLength={TEXTO_MAXIMO}
        placeholder={dica}
        value={rascunho}
        onFocus={(e) => e.target.select()}
        onChange={(e) => setRascunho(e.target.value)}
        onBlur={() => editor.terminarDeEscrever(id, rascunho)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if (e.nativeEvent.isComposing) return
          const terminou = e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey && !noToque())
          if (!terminou && e.key !== 'Tab') return
          e.preventDefault()
          editor.terminarDeEscrever(id, rascunho)
          if (e.key === 'Tab') editor.criarAoLado(id)
        }}
      />
    </>
  )
}

/** Cópias invisíveis do texto: dão a altura do item, que assim nunca fica menor que o texto. */
function Espelho({ texto, vezes }: { texto: string; vezes: number }) {
  return (
    <span className="mm-espelho" aria-hidden="true">
      {Array.from({ length: vezes }, (_, i) => (
        // O espaço no fim conta a última linha quando ela está vazia.
        <span key={i}>{`${texto}\u200b`}</span>
      ))}
    </span>
  )
}

/** O texto de um item, que vira caixa de escrever no mesmo lugar. `vezes`: ver `formas.ts`. */
export function TextoDoItem({
  id,
  texto,
  escrevendo,
  vezes = 1,
  dica = 'Escreva…',
  className,
}: {
  id: string
  texto: string
  escrevendo: boolean
  vezes?: number
  dica?: string
  className?: string
}) {
  return (
    <div className={cn('mm-texto', className)}>
      {escrevendo ? (
        <Caixa id={id} texto={texto} vezes={vezes} dica={dica} />
      ) : (
        <>
          {vezes > 1 && <Espelho texto={texto} vezes={vezes} />}
          <span className="mm-escrito">{texto || '\u200b'}</span>
        </>
      )}
    </div>
  )
}
