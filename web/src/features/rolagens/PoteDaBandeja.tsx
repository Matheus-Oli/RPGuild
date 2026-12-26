import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { useBandejaEscolhida } from '@/components/comum/bandejaDeDados'
import { Dados3D, type Dados3DHandle } from '@/components/comum/Dados3D'
import { coresDoTexto } from '@/lib/corDosDados'
import { chaveDoFeedDaBandeja, semValores, type ItemDoFeed, type Rolagem } from '@/lib/api/rolagens'
import { reduzMovimento } from '@/lib/movimento'
import { cn } from '@/lib/utils'
import { useBandeja, useSomDosDados } from './estado'
import { DURACAO_DO_MOMENTO_MS, EfeitoDoMomento } from './EfeitoDoMomento'
import { momentoDaRolagem, origensDoMomento, resultadoDaRolagem } from './resultado'
import {
  ESCALA_NO_POTE,
  escalaDosDados,
  naturalDaRolagem,
  notacaoDoDado3D,
  testeDaRolagem,
} from './regras'

/**
 * Largura (px) da área dos dados na bandeja do PC no tamanho em que ela abre. Ampliando a bandeja,
 * os dados crescem na mesma proporção a partir daqui.
 */
const LARGURA_DOS_DADOS = 278

/** Na fila, no máximo isso esperando; as que chegam depois vão direto para o histórico. */
const MAXIMO_NA_FILA = 3
/** Depois que os dados param, o resultado fica sozinho no pote por este tempo. */
const ESPERA_ENTRE_ROLAGENS = 1200
/** Se a biblioteca travar (sem WebGL, rede), desiste do 3D depois disso. */
const LIMITE_DA_ANIMACAO_MS = 15000
const TAMANHO_DO_FEED = 20

const esperar = (ms: number) => new Promise<void>((ok) => window.setTimeout(ok, ms))

interface NaFila {
  rolagem: Rolagem
  terminar: () => void
}

/**
 * O pote da bandeja aberta: um `DestinoDosDados` (registrado em `useBandeja`) por onde passam
 * todas as rolagens da campanha, com os valores do servidor. Uma anima por vez, com o nome de quem
 * rolou; as outras esperam ("+N na fila"), e com mais de 3 esperando as novas vão direto para o
 * histórico. A mesma rolagem (o POST desta aba e o `RollCreated`) entra uma vez só. A oculta do
 * mestre, para os jogadores, cai sem os números reais e com o pote borrado. Cada rolagem entra no
 * histórico curto quando para (ou na hora, sem animação).
 */
export function PoteDaBandeja({ campanhaId }: { campanhaId: string }) {
  const queryClient = useQueryClient()
  const sons = useSomDosDados((s) => s.ligado)
  const bandeja = useBandejaEscolhida()
  const { formato } = bandeja
  const dados = useRef<Dados3DHandle>(null)
  const fila = useRef<NaFila[]>([])
  const vistas = useRef(new Map<string, Promise<void>>())
  const pendentes = useRef(new Set<() => void>())
  const rodando = useRef(false)
  const falhou = useRef(false)
  const montado = useRef(true)
  const [atual, setAtual] = useState<Rolagem | null>(null)
  const [esperando, setEsperando] = useState(0)
  const [borrado, setBorrado] = useState(false)
  /** Os dados da rolagem atual pararam: o total aparece. */
  const [parou, setParou] = useState(false)
  /** Os dados de onde sai o efeito do crítico e da falha crítica. */
  const [origens, setOrigens] = useState<{ x: number; y: number }[]>([])

  useEffect(() => {
    montado.current = true
    const pendentesAgora = pendentes.current
    const filaAgora = fila.current

    const noHistorico = (r: Rolagem) =>
      queryClient.setQueryData<ItemDoFeed[]>(chaveDoFeedDaBandeja(campanhaId), (velho) =>
        !velho || velho.some((i) => i.type === 'roll' && i.roll.id === r.id)
          ? velho
          : [{ type: 'roll' as const, roll: r }, ...velho].slice(0, TAMANHO_DO_FEED),
      )

    const animar = async (r: Rolagem) => {
      const notacao = notacaoDoDado3D(r)
      if (!notacao || !dados.current || falhou.current || reduzMovimento()) return
      setBorrado(semValores(r))
      let limite = 0
      try {
        await Promise.race([
          dados.current.rolar(notacao, {
            escala: escalaDosDados(notacao, ESCALA_NO_POTE),
            cores: coresDoTexto(r.diceColor),
          }),
          new Promise((_, falha) => {
            limite = window.setTimeout(() => falha(new Error('3D demorou')), LIMITE_DA_ANIMACAO_MS)
          }),
        ])
      } catch {
        falhou.current = true
      } finally {
        window.clearTimeout(limite)
      }
    }

    const processar = async () => {
      if (rodando.current) return
      rodando.current = true
      let item = fila.current.shift()
      while (montado.current && item) {
        setEsperando(fila.current.length)
        setAtual(item.rolagem)
        setParou(false)
        await animar(item.rolagem)
        setOrigens(origensDoMomento(item.rolagem, dados.current?.onde() ?? []))
        setParou(true)
        noHistorico(item.rolagem)
        item.terminar()
        await esperar(
          momentoDaRolagem(item.rolagem) ? DURACAO_DO_MOMENTO_MS : ESPERA_ENTRE_ROLAGENS,
        )
        item = fila.current.shift()
      }
      rodando.current = false
    }

    const entrar = (r: Rolagem) => {
      const vista = vistas.current.get(r.id)
      if (vista) return vista
      let terminar = () => {}
      const promessa = new Promise<void>((ok) => {
        terminar = () => {
          pendentesAgora.delete(terminar)
          ok()
        }
      })
      pendentesAgora.add(terminar)
      vistas.current.set(r.id, promessa)
      if (fila.current.length >= MAXIMO_NA_FILA) {
        noHistorico(r)
        terminar()
      } else {
        fila.current.push({ rolagem: r, terminar })
        if (rodando.current) setEsperando(fila.current.length)
        void processar()
      }
      return promessa
    }

    useBandeja.getState().setPote({ animar: entrar })
    return () => {
      montado.current = false
      useBandeja.getState().setPote(null)
      // Quem espera (a fila da ficha) não fica preso: o que não animou vai para o histórico.
      filaAgora.splice(0).forEach((i) => noHistorico(i.rolagem))
      pendentesAgora.forEach((terminar) => terminar())
    }
  }, [campanhaId, queryClient])

  const oculta = atual ? semValores(atual) : false
  const natural = atual && !oculta ? naturalDaRolagem(atual) : null
  const resultado = atual && !oculta ? resultadoDaRolagem(atual) : null
  const momento = atual && parou ? momentoDaRolagem(atual) : null
  const efeito = atual && momento && (
    <EfeitoDoMomento
      key={atual.id}
      momento={momento}
      origens={origens}
      limite={formato.contorno}
      className="bj-dados3d"
    />
  )
  return (
    <div
      className={cn('bj-mesa', momento === 'falha' && 'ef-tremor')}
      style={{ '--bandeja-proporcao': formato.largura / formato.altura } as CSSProperties}
    >
      <img
        src={bandeja.src}
        alt={`Bandeja de dados (${formato.nome.toLowerCase()}, ${bandeja.nome.toLowerCase()})`}
        width={formato.largura}
        height={formato.altura}
        draggable={false}
      />
      {/* a rachadura fica embaixo dos dados; as lascas, por cima */}
      {momento === 'falha' && efeito}
      <Dados3D
        ref={dados}
        className={cn('bj-dados3d', borrado && 'borrado')}
        limite={formato.contorno}
        folga={formato.folga}
        reducao={formato.reducao}
        larguraBase={LARGURA_DOS_DADOS}
        sons={sons}
      />
      {momento === 'critico' && efeito}
      <div className="bj-res" role="status" aria-live="polite">
        {atual && (
          <>
            <LinkDaPessoa nick={atual.author.nick} className="font-bold">
              {atual.author.name}
            </LinkDaPessoa>{' '}
            · {testeDaRolagem(atual)}
            {parou ? (
              <>
                {' · '}
                <b className={cn('num', natural === 20 && 'vinte', natural === 1 && 'um')}>
                  {oculta ? '?' : (atual.total ?? '—')}
                </b>
                {resultado && (
                  <b className={resultado.classe}>
                    {' · '}
                    {resultado.curto}
                  </b>
                )}
              </>
            ) : (
              '…'
            )}
          </>
        )}
      </div>
      {esperando > 0 && <span className="bj-fila">+{esperando} na fila</span>}
    </div>
  )
}
