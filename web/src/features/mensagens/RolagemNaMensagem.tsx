import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { bandejaDoValor } from '@/components/comum/bandejaDeDados'
import { halo } from '@/components/comum/acabamentoDoDado'
import { DURACAO_DO_MOMENTO_MS, EfeitoDoMomento } from '@/features/rolagens/EfeitoDoMomento'
import { useSomDosDados } from '@/features/rolagens/estado'
import { Faces } from '@/features/rolagens/Faces'
import {
  ESCALA_NO_POTE,
  escalaDosDados,
  formulaDaRolagem,
  naturalDaRolagem,
  notacaoDoDado3D,
  testeDaRolagem,
} from '@/features/rolagens/regras'
import {
  momentoDaRolagem,
  origensDoMomento,
  resultadoDaRolagem,
} from '@/features/rolagens/resultado'
import type { RolagemDoCartao } from '@/lib/api/conversas'
import { coresDoTexto } from '@/lib/corDosDados'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'
import { cenaGuardada, pedirCena, usePalco, type Cena, type Lance } from './palco'

/** Quanto da bandeja precisa estar à vista para os dados caírem. */
const A_VISTA = 0.6

/** As mensagens cujos dados já rolaram nesta visita: voltar à conversa não rola de novo. */
const jaRolaram = new Set<string>()

interface RolagemNaMensagemProps {
  mensagemId: string
  rolagem: RolagemDoCartao
  /** A pessoa ainda não tinha visto esta mensagem: os dados rolam quando ela aparece. */
  nova: boolean
}

/**
 * A rolagem mandada na conversa: os dados 3D na bandeja de quem rolou e o resultado embaixo. Rola uma
 * vez, sem som, quando a pessoa vê a mensagem pela primeira vez; clicar na bandeja repete, com som.
 * O resultado é sempre o que o servidor sorteou. Rolagem com dados demais, ou navegador sem 3D: o
 * cartão com as faces.
 */
export function RolagemNaMensagem(props: RolagemNaMensagemProps) {
  const notacao = notacaoDoDado3D(props.rolagem)
  const falhou = usePalco((p) => p.falhou)
  if (!notacao || falhou)
    return (
      <div className="ms-rolagem">
        <Resultado rolagem={props.rolagem} comFaces />
      </div>
    )
  return <NaBandeja {...props} notacao={notacao} />
}

type Fase = 'esperando' | 'rolando' | 'parada'

function NaBandeja({
  mensagemId,
  rolagem,
  nova,
  notacao,
}: RolagemNaMensagemProps & { notacao: string }) {
  const { diceColor, trayColor } = rolagem
  const bandeja = bandejaDoValor(trayColor)
  const { formato } = bandeja
  const cores = useMemo(() => coresDoTexto(diceColor), [diceColor])
  const lance = useMemo<Lance>(
    () => ({
      chave: [mensagemId, formato.id, diceColor].join('|'),
      notacao,
      escala: escalaDosDados(notacao, ESCALA_NO_POTE),
      cores,
      formato,
    }),
    [mensagemId, notacao, cores, diceColor, formato],
  )

  const [semMovimento] = useState(reduzMovimento)
  const [estreia] = useState(() => nova && !semMovimento && !jaRolaram.has(mensagemId))
  const [cena, setCena] = useState<Cena | null>(() => cenaGuardada(lance.chave) ?? null)
  const [fase, setFase] = useState<Fase>(estreia ? 'esperando' : 'parada')
  /** Quantas vezes rolou aqui: o efeito do crítico toca uma vez em cada. */
  const [vez, setVez] = useState(0)
  const [comEfeito, setComEfeito] = useState(false)
  const vaga = useRef<HTMLDivElement>(null)
  const desistir = useRef<(() => void) | null>(null)

  const rolar = (sons: boolean) => {
    if (!vaga.current) return
    desistir.current?.()
    desistir.current = pedirCena({
      lance,
      vaga: vaga.current,
      animar: {
        sons,
        aoComecar: () => {
          jaRolaram.add(mensagemId)
          setComEfeito(false)
          setFase('rolando')
        },
      },
      entregar: (nova) => {
        desistir.current = null
        setCena(nova)
        setFase('parada')
        setVez((v) => v + 1)
        setComEfeito(true)
      },
    })
  }
  const rolarRef = useRef(rolar)
  useEffect(() => {
    rolarRef.current = rolar
  })

  // Só pede a cena quando a bandeja aparece na tela; se sair antes da vez dela, desiste.
  const falta = fase === 'esperando' ? 'rolar' : fase === 'parada' && !cena ? 'foto' : null
  useEffect(() => {
    const alvo = vaga.current
    if (!alvo || !falta) return
    let cancelar: (() => void) | null = null
    const obs = new IntersectionObserver(
      ([entrada]) => {
        if (!entrada.isIntersecting) {
          cancelar?.()
          cancelar = null
          if (falta === 'rolar') desistir.current?.()
          desistir.current = null
        } else if (falta === 'rolar') {
          if (!desistir.current) rolarRef.current(false)
        } else {
          cancelar ??= pedirCena({ lance, vaga: alvo, animar: null, entregar: setCena })
        }
      },
      { threshold: falta === 'rolar' ? A_VISTA : 0 },
    )
    obs.observe(alvo)
    return () => {
      obs.disconnect()
      cancelar?.()
    }
  }, [falta, lance])

  useEffect(() => () => desistir.current?.(), [])

  useEffect(() => {
    if (!comEfeito) return
    const prazo = window.setTimeout(() => setComEfeito(false), DURACAO_DO_MOMENTO_MS)
    return () => window.clearTimeout(prazo)
  }, [comEfeito, vez])

  const momento = momentoDaRolagem(rolagem)
  const origens = useMemo(() => origensDoMomento(rolagem, cena?.onde ?? []), [rolagem, cena])
  const efeito = comEfeito && momento && (
    <EfeitoDoMomento
      key={vez}
      momento={momento}
      origens={origens}
      limite={formato.contorno}
      className="bj-dados3d"
    />
  )

  return (
    <div className="ms-rolagem">
      <button
        type="button"
        className={cn('ms-bandeja', comEfeito && momento === 'falha' && 'ef-tremor')}
        style={{ '--bandeja-proporcao': formato.largura / formato.altura } as CSSProperties}
        aria-label="Rolar os dados de novo"
        title="Rolar de novo"
        disabled={semMovimento || fase !== 'parada'}
        onClick={() => rolar(useSomDosDados.getState().ligado)}
      >
        <img src={bandeja.src} alt="" width={formato.largura} height={formato.altura} />
        {/* a rachadura fica embaixo dos dados; as lascas, por cima */}
        {momento === 'falha' && efeito}
        <div ref={vaga} className="ms-dados">
          {cena && fase !== 'rolando' && (
            <img
              src={cena.foto}
              alt=""
              style={{
                filter: halo(cores),
                clipPath: `polygon(${formato.contorno.map(([x, y]) => `${x * 100}% ${y * 100}%`).join(', ')})`,
              }}
            />
          )}
        </div>
        {momento === 'critico' && efeito}
      </button>
      <Resultado rolagem={rolagem} escondido={fase !== 'parada'} />
    </div>
  )
}

interface ResultadoProps {
  rolagem: RolagemDoCartao
  /** Os dados ainda não pararam: o lugar do resultado fica guardado. */
  escondido?: boolean
  /** Sem os dados 3D, o valor de cada um aparece escrito. */
  comFaces?: boolean
}

function Resultado({ rolagem, escondido = false, comFaces = false }: ResultadoProps) {
  const resultado = resultadoDaRolagem(rolagem)
  const natural = naturalDaRolagem(rolagem)
  return (
    <div className={cn('ms-resultado', escondido && 'ms-rolando')}>
      <span
        className={cn('ms-total num', natural === 20 && 'ms-vinte', natural === 1 && 'ms-um')}
        aria-label="Total"
      >
        {rolagem.total ?? '?'}
      </span>
      <span className="ms-cartao-txt">
        <small>{rolagem.character?.name ?? rolagem.author.name}</small>
        <b>{testeDaRolagem(rolagem)}</b>
        <small className="num">{formulaDaRolagem(rolagem)}</small>
        <Faces rolagem={rolagem} className={comFaces ? 'ms-cartao-faces' : 'sr-only'} />
        {resultado && <b className={cn('ms-nivel', resultado.classe)}>{resultado.texto}</b>}
      </span>
    </div>
  )
}
