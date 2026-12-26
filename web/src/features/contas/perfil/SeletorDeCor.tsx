import { useId, useMemo, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Campo, Entrada } from '@/components/comum/Campos'
import { FotoDoDado } from '@/components/comum/FotoDoDado'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { DadoLivre } from '@/lib/corDosDados'

/** Matiz de 0 a 360; saturação e brilho de 0 a 1. */
interface Hsv {
  h: number
  s: number
  v: number
}

function paraHsv(hex: string): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255)
  const v = Math.max(r, g, b)
  const d = v - Math.min(r, g, b)
  if (d === 0) return { h: 0, s: 0, v }
  const h = v === r ? (g - b) / d : v === g ? 2 + (b - r) / d : 4 + (r - g) / d
  return { h: (h * 60 + 360) % 360, s: d / v, v }
}

function paraHex({ h, s, v }: Hsv) {
  const canal = (n: number) => {
    const k = (n + h / 60) % 6
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))))
      .toString(16)
      .padStart(2, '0')
  }
  return `#${canal(5)}${canal(3)}${canal(1)}`
}

/** O que a pessoa digitou ou colou ("F00", "#ff0000") → "#rrggbb", se já for uma cor. */
function lerHex(texto: string) {
  const digitos = texto.trim().replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(digitos)) return `#${digitos}`
  if (/^[0-9a-f]{3}$/.test(digitos)) return `#${digitos.replace(/./g, '$&$&')}`
  return undefined
}

const limitar = (n: number) => Math.min(1, Math.max(0, n))

interface SeletorDeCorProps {
  rotulo: string
  aberto: boolean
  valor: string
  comACor: (cor: string) => DadoLivre
  onFechar: () => void
  onUsar: (cor: string) => void
}

/** O seletor de cor do celular: a área de tons, o matiz e o código hex, com o dado mudando junto. */
export function SeletorDeCor({ aberto, onFechar, ...props }: SeletorDeCorProps) {
  const titulo = useId()
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId={titulo} folha>
      {/* Montado a cada abertura: começa sempre na cor atual. */}
      {aberto && <Conteudo {...props} titulo={titulo} onFechar={onFechar} />}
    </Modal>
  )
}

function Conteudo({
  rotulo,
  valor,
  comACor,
  onFechar,
  onUsar,
  titulo,
}: Omit<SeletorDeCorProps, 'aberto'> & { titulo: string }) {
  const campo = useId()
  const [cor, setCor] = useState(valor)
  // Guardado à parte da cor: em cinza, preto e branco o hex não diz o matiz.
  const [hsv, setHsv] = useState(() => paraHsv(valor))
  const [texto, setTexto] = useState(valor.toUpperCase())
  const invalido = !lerHex(texto)

  const mover = (parte: Partial<Hsv>) => {
    const novo = { ...hsv, ...parte }
    const hex = paraHex(novo)
    setHsv(novo)
    setCor(hex)
    setTexto(hex.toUpperCase())
  }
  const digitar = (novo: string) => {
    setTexto(novo)
    const hex = lerHex(novo)
    if (!hex) return
    setCor(hex)
    setHsv(paraHsv(hex))
  }
  const tocar = (e: PointerEvent<HTMLDivElement>) => {
    const area = e.currentTarget.getBoundingClientRect()
    mover({
      s: limitar((e.clientX - area.left) / area.width),
      v: 1 - limitar((e.clientY - area.top) / area.height),
    })
  }
  const tecla = (e: KeyboardEvent) => {
    const passo = {
      ArrowLeft: { s: limitar(hsv.s - 0.02) },
      ArrowRight: { s: limitar(hsv.s + 0.02) },
      ArrowUp: { v: limitar(hsv.v + 0.02) },
      ArrowDown: { v: limitar(hsv.v - 0.02) },
    }[e.key]
    if (!passo) return
    e.preventDefault()
    mover(passo)
  }

  return (
    <form
      className="flex flex-col gap-4 overflow-y-auto p-6 *:shrink-0"
      onSubmit={(e) => {
        e.preventDefault()
        if (!invalido) onUsar(cor)
      }}
    >
      <h2 id={titulo} className="m-0 pr-9 font-cinzel text-[21px] leading-7 font-bold">
        {rotulo}
      </h2>
      <FecharModal onClick={onFechar} />
      {/* O código fica em cima para o teclado do celular não cobrir nem ele nem o dado. */}
      <div className="flex items-center gap-4">
        <Previa dado={comACor(cor)} />
        <div className="min-w-0 flex-auto">
          <Campo
            id={campo}
            rotulo="Código hex"
            erro={invalido ? 'Use 6 letras ou números, como #2E6F73.' : undefined}
          >
            <Entrada
              id={campo}
              value={texto}
              invalido={invalido}
              maxLength={9}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              onChange={(e) => digitar(e.target.value)}
            />
          </Campo>
        </div>
      </div>
      <div
        role="slider"
        tabIndex={0}
        data-autofoco
        aria-label="Tom"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(hsv.s * 100)}
        aria-valuetext={`Saturação ${Math.round(hsv.s * 100)}%, brilho ${Math.round(hsv.v * 100)}%`}
        className="pf-cor-tons"
        style={{ backgroundColor: `hsl(${hsv.h} 100% 50%)` }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          tocar(e)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && tocar(e)}
        onKeyDown={tecla}
      >
        <span
          className="pf-cor-alvo"
          style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: cor }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={359}
        value={Math.round(hsv.h) % 360}
        aria-label="Matiz"
        className="pf-cor-matiz"
        onChange={(e) => mover({ h: Number(e.target.value) })}
      />
      <Button type="submit" disabled={invalido}>
        USAR COR
      </Button>
    </form>
  )
}

/** À parte para o dado só mudar de objeto (e ser fotografado de novo) quando a cor muda. */
function Previa({ dado }: { dado: DadoLivre }) {
  const { cor, numeros, textura, material, fonte } = dado
  return (
    <FotoDoDado
      escolha={useMemo(
        () => ({ tipo: 'livre', cor, numeros, textura, material, fonte }),
        [cor, numeros, textura, material, fonte],
      )}
      className="pf-cor-previa"
    />
  )
}
