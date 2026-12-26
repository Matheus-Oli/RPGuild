import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { halo } from '@/components/comum/acabamentoDoDado'
import { FotoDoDado } from '@/components/comum/FotoDoDado'
import { montarDado, type DadoMontado } from '@/components/comum/fotoDoDado'
import { coresDaEscolha, type DadoLivre } from '@/lib/corDosDados'

/** Quanto esperar a cor parar de mudar antes de montar outro dado. */
const ESPERA_MS = 80
/** Uma volta a cada 14 segundos. */
const VOLTA_POR_MS = (2 * Math.PI) / 14000
/** Quanto o dado gira por pixel arrastado. */
const GIRO_POR_PX = 0.012
/** Quanto tempo ele fica parado depois que a pessoa solta. */
const DESCANSO_MS = 2500

/**
 * A prévia do dado no Perfil: gira devagar sozinha e com o dedo ou o mouse. Com "reduzir movimento",
 * só com a pessoa. Sem WebGL, a miniatura de sempre.
 */
export function DadoGirando({ escolha }: { escolha: DadoLivre }) {
  const tela = useRef<HTMLCanvasElement>(null)
  const dado = useRef<DadoMontado>(null)
  /** O giro acumulado (lado e baixo, na ordem): o dado novo aparece virado como o anterior. */
  const giros = useRef<[number, number][]>([])
  const mexeu = useRef(false)
  const arrasto = useRef<{ x: number; y: number }>(null)
  const paradoAte = useRef(0)
  const [semWebGL, setSemWebGL] = useState(false)

  const girar = (lado: number, baixo: number) => {
    const ultimo = giros.current.at(-1)
    if (ultimo && !ultimo[1] && !baixo) ultimo[0] += lado
    else giros.current.push([lado, baixo])
    dado.current?.girar(lado, baixo)
    mexeu.current = true
  }

  useEffect(() => {
    let valendo = true
    const espera = setTimeout(() => {
      montarDado(coresDaEscolha(escolha)).then(
        (novo) => {
          if (!valendo) return novo.descartar()
          giros.current.forEach(([lado, baixo]) => novo.girar(lado, baixo))
          dado.current?.descartar()
          dado.current = novo
          mexeu.current = true
        },
        () => {
          if (valendo) setSemWebGL(true)
        },
      )
    }, ESPERA_MS)
    return () => {
      valendo = false
      clearTimeout(espera)
    }
  }, [escolha])

  useEffect(() => {
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let quadro = 0
    let antes = performance.now()
    const passo = (agora: number) => {
      // Uma aba que volta do fundo não dá um salto.
      const passou = Math.min(agora - antes, 50)
      antes = agora
      quadro = requestAnimationFrame(passo)
      if (!dado.current) return
      if (!parado && !arrasto.current && agora > paradoAte.current) girar(passou * VOLTA_POR_MS, 0)
      const c = mexeu.current && tela.current?.getContext('2d')
      if (!c) return
      mexeu.current = false
      const { width, height } = c.canvas
      c.clearRect(0, 0, width, height)
      c.drawImage(dado.current.desenhar(), 0, 0, width, height)
    }
    quadro = requestAnimationFrame(passo)
    return () => {
      cancelAnimationFrame(quadro)
      dado.current?.descartar()
      dado.current = null
    }
  }, [])

  if (semWebGL) return <FotoDoDado escolha={escolha} className="pf-previa" />

  const soltar = () => {
    arrasto.current = null
    paradoAte.current = performance.now() + DESCANSO_MS
  }
  const arrastar = (e: PointerEvent) => {
    if (!arrasto.current) return
    const { x, y } = arrasto.current
    girar((e.clientX - x) * GIRO_POR_PX, (e.clientY - y) * GIRO_POR_PX)
    arrasto.current = { x: e.clientX, y: e.clientY }
  }

  return (
    <span
      aria-hidden="true"
      className="cd-foto pf-previa pf-girando"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        arrasto.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerMove={arrastar}
      onPointerUp={soltar}
      onPointerCancel={soltar}
    >
      <canvas
        ref={tela}
        width={384}
        height={384}
        style={{ filter: halo(coresDaEscolha(escolha)) }}
      />
    </span>
  )
}
