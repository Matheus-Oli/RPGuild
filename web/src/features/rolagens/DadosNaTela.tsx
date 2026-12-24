import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { coresDoTexto } from '@/lib/corDosDados'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'
import type { DestinoDosDados } from './destino'
import { EfeitoDoMomento } from './EfeitoDoMomento'
import { useSomDosDados } from './estado'
import { escalaDosDados, notacaoDoDado3D } from './regras'
import { momentoDaRolagem, origensDoMomento, type Momento } from './resultado'

/** Depois que os dados param, quanto tempo eles ficam na tela antes de sumir. */
const DADOS_NA_TELA_MS = 2400
/** Se a biblioteca travar (sem WebGL, rede), desiste do 3D depois disso. */
const LIMITE_DA_ANIMACAO_MS = 15000

/**
 * O destino "tela": os dados caem na tela inteira, numa camada transparente por cima da página que
 * não segura clique nenhum. A camada (e a biblioteca do 3D) só é montada na primeira rolagem. Com o
 * movimento reduzido, ou se o 3D falhar uma vez, as rolagens seguintes vão sem animação.
 */
export function DadosNaTela({ ref }: { ref?: Ref<DestinoDosDados> }) {
  const sons = useSomDosDados((s) => s.ligado)
  const [montado, setMontado] = useState(false)
  const [visivel, setVisivel] = useState(false)
  const [efeito, setEfeito] = useState<{
    id: string
    momento: Momento
    origens: { x: number; y: number }[]
  } | null>(null)
  const dadosRef = useRef<Dados3DHandle | null>(null)
  const esperando = useRef<((dados: Dados3DHandle) => void)[]>([])
  const falhou = useRef(false)
  const sumir = useRef(0)

  const receber = useCallback((dados: Dados3DHandle | null) => {
    dadosRef.current = dados
    if (dados) esperando.current.splice(0).forEach((ok) => ok(dados))
  }, [])

  useImperativeHandle(
    ref,
    () => ({
      animar: async (rolagem) => {
        const notacao = notacaoDoDado3D(rolagem)
        if (!notacao || falhou.current || reduzMovimento()) return
        window.clearTimeout(sumir.current)
        setMontado(true)
        setVisivel(true)
        setEfeito(null)
        const dados =
          dadosRef.current ?? (await new Promise<Dados3DHandle>((ok) => esperando.current.push(ok)))
        let limite = 0
        try {
          await Promise.race([
            dados.rolar(notacao, {
              escala: escalaDosDados(notacao),
              cores: coresDoTexto(rolagem.diceColor),
            }),
            new Promise((_, falha) => {
              limite = window.setTimeout(
                () => falha(new Error('3D demorou')),
                LIMITE_DA_ANIMACAO_MS,
              )
            }),
          ])
        } catch {
          falhou.current = true
          setVisivel(false)
          return
        } finally {
          window.clearTimeout(limite)
        }
        const momento = momentoDaRolagem(rolagem)
        if (momento)
          setEfeito({ id: rolagem.id, momento, origens: origensDoMomento(rolagem, dados.onde()) })
        sumir.current = window.setTimeout(() => setVisivel(false), DADOS_NA_TELA_MS)
      },
    }),
    [],
  )

  useEffect(() => () => window.clearTimeout(sumir.current), [])

  if (!montado) return null
  const camada = efeito && (
    <EfeitoDoMomento key={efeito.id} momento={efeito.momento} origens={efeito.origens} />
  )
  const falha = efeito?.momento === 'falha'
  return createPortal(
    <div className={cn('rf-tela', visivel && 'visivel', falha && 'ef-tremor')} aria-hidden="true">
      {falha && camada}
      <Dados3D ref={receber} sons={sons} />
      {!falha && camada}
    </div>,
    document.body,
  )
}
