import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { coresDaRolagem } from '@/lib/corDosDados'
import { temaLigadoAgora } from '@/lib/temaDoSistema'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'
import type { DestinoDosDados } from './destino'
import { useSomDosDados } from './estado'
import { escalaDosDados, notacaoDoDado3D } from './regras'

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
        const dados =
          dadosRef.current ?? (await new Promise<Dados3DHandle>((ok) => esperando.current.push(ok)))
        let limite = 0
        try {
          await Promise.race([
            dados.rolar(notacao, {
              escala: escalaDosDados(notacao),
              cores: coresDaRolagem(rolagem.diceColor, temaLigadoAgora()),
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
        sumir.current = window.setTimeout(() => setVisivel(false), DADOS_NA_TELA_MS)
      },
    }),
    [],
  )

  useEffect(() => () => window.clearTimeout(sumir.current), [])

  if (!montado) return null
  return createPortal(
    <div className={cn('rf-tela', visivel && 'visivel')} aria-hidden="true">
      <Dados3D ref={receber} sons={sons} />
    </div>,
    document.body,
  )
}
