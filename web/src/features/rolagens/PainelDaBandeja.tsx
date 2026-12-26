import { useQueryClient } from '@tanstack/react-query'
import { Dices, Palette, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Link } from 'react-router'
import { createPortal } from 'react-dom'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { EscolhaDaCorDaBandeja } from '@/components/comum/EscolhaDaCorDaBandeja'
import { EscolhaDaCorDosDados } from '@/components/comum/EscolhaDaCorDosDados'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { useUsuario } from '@/lib/api/me'
import { isApiError } from '@/lib/api/problem'
import { chaveDoFeedDaBandeja, pedirTeste, type PedidoDeTeste } from '@/lib/api/rolagens'
import { avisar } from '@/lib/avisos'
import { useBandejaAoVivoNoHub, useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { cn } from '@/lib/utils'
import { modalAberto } from '@/features/tours/dom'
import { useBandeja, useBandejaDaTela, useSomDosDados } from './estado'
import { CardDoPedido } from './CardDoPedido'
import { FeedDaBandeja } from './FeedDaBandeja'
import { SeletorDoModo, SeloDoModo } from './ModoDaMesa'
import { PoteDaBandeja } from './PoteDaBandeja'
import { BANDEJA_LIVRE } from './regras'
import { RolarNaBandeja } from './RolarNaBandeja'
import { BotaoMaximizar, DicaDaJanela } from './JanelaFlutuante'
import { BORDAS, useJanelaMovel } from './useJanelaMovel'

/** Avatares de quem está com a bandeja aberta: até 5 e "+N". */
const MAXIMO_DE_AVATARES = 5

function Presenca({ campanha }: { campanha: DetalheDaCampanha }) {
  const pessoas = (campanha.tray ?? BANDEJA_LIVRE).openBy
  const visiveis = pessoas.slice(0, MAXIMO_DE_AVATARES)
  const resto = pessoas.length - visiveis.length
  return (
    <div className="bj-quem">
      <span className="lb">Na bandeja agora</span>
      <ul className="bj-av" aria-label={`${pessoas.length} com a bandeja aberta`}>
        {visiveis.map((p) => (
          <li key={p.userId} className="bj-avi" title={p.name}>
            <LinkDaPessoa nick={p.nick} aria-label={p.name}>
              <Avatar nome={p.name} url={p.avatarUrl} className="bj-avi-img" />
            </LinkDaPessoa>
            <i aria-hidden="true" />
          </li>
        ))}
        {resto > 0 && (
          <li
            className="bj-avi bj-avi-mais"
            title={pessoas
              .slice(MAXIMO_DE_AVATARES)
              .map((p) => p.name)
              .join(', ')}
          >
            +{resto}
          </li>
        )}
      </ul>
    </div>
  )
}

interface PainelDaBandejaProps {
  campanha: DetalheDaCampanha
  /**
   * `flutuante`: no PC (a partir de 1024 px), um painel no canto inferior direito, saindo do botão,
   * com o pote à esquerda e o resto à direita; a página atrás continua usável. Move pelo cabeçalho
   * e muda de tamanho pelas bordas: o pote e a coluna da direita crescem junto, o cabeçalho não. `gaveta`: no
   * celular, subindo de baixo. `painel`: encaixada na tela, no lugar onde foi desenhada (Modo sessão).
   * Nenhum deles tem fundo escuro: não é um popup.
   */
  como: 'flutuante' | 'gaveta' | 'painel'
  /** A ficha aberta na tela (na página da ficha): o card do pedido responde com ela, se for sua. */
  fichaId?: string
  /** Ao fechar pelo X, além de fechar a bandeja. */
  aoFechar?: () => void
}

/**
 * A bandeja da mesa aberta: presença (`OpenTray` enquanto estiver na tela), o pote com o dado 3D,
 * o rolar pela bandeja e as últimas rolagens da mesa. Toda rolagem da campanha (`RollCreated`)
 * passa pelo pote. Esc fecha (com as cores abertas, fecha só elas); o foco vai para o título ao
 * abrir. Clicar fora não fecha: a ficha atrás continua usável com a bandeja aberta.
 */
export function PainelDaBandeja({ campanha, como, fichaId, aoFechar }: PainelDaBandejaProps) {
  const queryClient = useQueryClient()
  const { usuario } = useUsuario()
  const bandeja = useBandejaDaTela(campanha.id)
  const fechar = () => {
    bandeja.fechar()
    aoFechar?.()
  }
  const som = useSomDosDados()
  const tituloId = useId()
  const corId = useId()
  const [corAberta, setCorAberta] = useState(false)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const paletaRef = useRef<HTMLButtonElement>(null)
  const corRef = useRef<HTMLDivElement>(null)
  const flutuante = como === 'flutuante'
  const encaixada = como === 'painel'
  const {
    ref: janelaRef,
    estilo: estiloDaJanela,
    eventos: gestosDaJanela,
    maximizada,
    alternarMaximizada,
    aoDuploClique,
  } = useJanelaMovel(flutuante)

  useBandejaAoVivoNoHub(campanha.id, true)

  useEventoDaCampanha('RollCreated', (r) => {
    if (r.campaignId === campanha.id) void useBandeja.getState().pote?.animar(r)
  })
  // Pedido encerrado vira uma linha do histórico curto: busca de novo.
  useEventoDaCampanha('RollRequestChanged', ({ rollRequest }) => {
    if (rollRequest.status === 'closed')
      void queryClient.invalidateQueries({ queryKey: chaveDoFeedDaBandeja(campanha.id) })
  })

  // Encaixada, ela já nasce na tela: não tira o foco de ninguém.
  useEffect(() => {
    if (!encaixada) tituloRef.current?.focus({ preventScroll: true })
  }, [encaixada])

  /** Só o mestre: o Opposed do Fabula Ultima empatou, e ele pede o mesmo Check de novo. */
  const repetir = async (anterior: PedidoDeTeste) => {
    const { check } = anterior
    try {
      const pedido = await pedirTeste(campanha.id, {
        check,
        userIds: anterior.targets
          .filter((t) => t.userId !== check.opposed?.userId)
          .map((t) => t.userId),
        ...(anterior.blind ? { blind: true } : {}),
      })
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray ? { ...c, tray: { ...c.tray, rollRequest: pedido } } : c,
      )
    } catch (e) {
      avisar(
        isApiError(e) && e.status === 409
          ? 'Já existe um pedido aberto. Encerre-o para pedir de novo.'
          : 'Não foi possível pedir de novo. Tente outra vez.',
        'erro',
      )
    }
  }

  const fecharCor = (devolverFoco: boolean) => {
    setCorAberta(false)
    if (devolverFoco) paletaRef.current?.focus({ preventScroll: true })
  }

  // As cores flutuam sobre o pote: um clique fora delas (e fora da paleta) fecha.
  useEffect(() => {
    if (!corAberta) return
    const clique = (e: PointerEvent) => {
      const alvo = e.target as Node
      if (corRef.current?.contains(alvo) || paletaRef.current?.contains(alvo)) return
      const focoDentro = corRef.current?.contains(document.activeElement) ?? false
      setCorAberta(false)
      if (focoDentro) paletaRef.current?.focus({ preventScroll: true })
    }
    document.addEventListener('pointerdown', clique)
    return () => document.removeEventListener('pointerdown', clique)
  }, [corAberta])

  // Esc fecha primeiro as cores; só com elas fechadas fecha a bandeja (a encaixada só fecha pelo X).
  const tecla = (e: Pick<KeyboardEvent, 'key' | 'defaultPrevented' | 'stopPropagation'>) => {
    if (e.key !== 'Escape' || e.defaultPrevented || (encaixada && !corAberta)) return
    e.stopPropagation()
    if (corAberta) fecharCor(true)
    else fechar()
  }
  const teclaRef = useRef(tecla)
  useEffect(() => {
    teclaRef.current = tecla
  })

  // Um clique no pote deixa o foco no `body`: o Esc dali também fecha. Com o foco na página (um
  // campo da ficha) ou com um modal aberto por cima, o Esc é deles. (O Esc com o foco dentro da
  // bandeja já parou no `onKeyDown` e não chega aqui.)
  useEffect(() => {
    if (!flutuante) return
    const naJanela = (e: globalThis.KeyboardEvent) => {
      if (document.activeElement !== document.body || modalAberto()) return
      teclaRef.current(e)
    }
    window.addEventListener('keydown', naJanela)
    return () => window.removeEventListener('keydown', naJanela)
  }, [flutuante])

  // No PC, uma janela não modal (`dialog` sem `aria-modal`): abre pelo botão, recebe o foco e
  // fecha com Esc, mas a página atrás continua acessível. No celular, o `aside` de sempre.
  const painel = (
    <aside
      ref={janelaRef}
      id="bandeja-da-mesa"
      className={cn('bj', `bj-${como}`)}
      style={estiloDaJanela}
      role={flutuante ? 'dialog' : undefined}
      aria-labelledby={tituloId}
      onKeyDown={tecla}
    >
      {flutuante &&
        BORDAS.map((b) => (
          <span
            key={b}
            aria-hidden="true"
            data-borda={b}
            className={`bj-borda bj-borda-${b}`}
            {...gestosDaJanela}
          />
        ))}
      <div
        className={cn('bj-cab', flutuante && 'bj-cab-move')}
        data-borda={flutuante ? 'mover' : undefined}
        {...(flutuante ? { ...gestosDaJanela, onDoubleClick: aoDuploClique } : {})}
      >
        <span className="bj-cab-ico" aria-hidden="true">
          <Dices size={20} strokeWidth={1.8} />
        </span>
        <div>
          <h2 id={tituloId} ref={tituloRef} tabIndex={-1}>
            Bandeja da mesa
          </h2>
          <small>
            <SeloDoModo modo={campanha.tray?.mode ?? 'free'} /> {campanha.name}
          </small>
        </div>
        {flutuante && <Presenca campanha={campanha} />}
        {flutuante && campanha.role === 'gm' && <SeletorDoModo campanha={campanha} />}
        <button
          ref={paletaRef}
          type="button"
          className="bj-x"
          aria-expanded={corAberta}
          aria-controls={corId}
          aria-label="Cores dos dados e da bandeja"
          title="Cores dos dados e da bandeja"
          onClick={() => (corAberta ? fecharCor(true) : setCorAberta(true))}
        >
          <Palette aria-hidden="true" size={19} strokeWidth={1.8} />
        </button>
        <button
          type="button"
          className="bj-x"
          aria-pressed={!som.ligado}
          aria-label={som.ligado ? 'Silenciar os dados' : 'Ligar o som dos dados'}
          title={som.ligado ? 'Silenciar os dados' : 'Ligar o som dos dados'}
          onClick={som.alternar}
        >
          {som.ligado ? (
            <Volume2 aria-hidden="true" size={19} strokeWidth={1.8} />
          ) : (
            <VolumeX aria-hidden="true" size={19} strokeWidth={1.8} />
          )}
        </button>
        {flutuante && <BotaoMaximizar maximizada={maximizada} onAlternar={alternarMaximizada} />}
        <button
          type="button"
          className="bj-x"
          aria-label="Fechar a bandeja"
          title="Fechar a bandeja"
          onClick={fechar}
        >
          <X aria-hidden="true" size={19} strokeWidth={1.8} />
        </button>
        {corAberta && (
          <div id={corId} ref={corRef} className="bj-cor" data-sem-arraste>
            <span className="lb">Seu dado · todos na mesa veem</span>
            <EscolhaDaCorDosDados />
            <Link to="/perfil" className="bj-link">
              Personalizar no Perfil
            </Link>
            <span className="lb">Sua bandeja · na mesa, só você vê</span>
            <EscolhaDaCorDaBandeja />
          </div>
        )}
        {!flutuante && campanha.role === 'gm' && <SeletorDoModo campanha={campanha} />}
      </div>
      {flutuante && <DicaDaJanela />}
      {/* O pote fica sempre à vista: só o que vem depois dele rola. */}
      {flutuante ? (
        <div className="bj-palco">
          <PoteDaBandeja campanhaId={campanha.id} />
        </div>
      ) : (
        <div className="bj-fixo">
          <Presenca campanha={campanha} />
          <PoteDaBandeja campanhaId={campanha.id} />
        </div>
      )}
      <AreaDeRolagem rotulo="Rolar e últimas rolagens">
        <div className="bj-corpo">
          <CardDoPedido campanha={campanha} meuId={usuario?.id} fichaId={fichaId} />
          <RolarNaBandeja campanha={campanha} meuId={usuario?.id} />
          <FeedDaBandeja
            campanhaId={campanha.id}
            aoRepetir={campanha.role === 'gm' ? (p) => void repetir(p) : undefined}
            clocks={campanha.role === 'gm' && campanha.system.slug === 'fu'}
          />
        </div>
      </AreaDeRolagem>
    </aside>
  )
  if (encaixada) return painel
  // Num portal: dentro de um ancestral com `transform`, o `fixed` ficaria preso nele.
  return createPortal(painel, document.body)
}

/**
 * O botão flutuante da bandeja (para `BotoesFlutuantes`), com quantas outras pessoas estão com ela
 * aberta. Some enquanto a bandeja está aberta; ao fechar, o foco volta para ele.
 */
export function BotaoDaBandeja({ campanha }: { campanha: DetalheDaCampanha }) {
  const { usuario } = useUsuario()
  const { aberta, abrir } = useBandejaDaTela(campanha.id)
  const botao = useRef<HTMLButtonElement>(null)
  const estavaAberta = useRef(aberta)
  const outros = (campanha.tray ?? BANDEJA_LIVRE).openBy.filter(
    (p) => p.userId !== usuario?.id,
  ).length

  useEffect(() => {
    const ativo = document.activeElement
    if (estavaAberta.current && !aberta && (!ativo || ativo === document.body))
      botao.current?.focus({ preventScroll: true })
    estavaAberta.current = aberta
  }, [aberta])

  return (
    <button
      ref={botao}
      type="button"
      className={cn('botao-flutuante bj-fab', aberta && 'escondido')}
      aria-expanded={aberta}
      aria-controls="bandeja-da-mesa"
      data-tour="bandeja"
      aria-label={
        outros
          ? `Abrir a bandeja da mesa (${outros} ${outros === 1 ? 'pessoa' : 'pessoas'} com ela aberta)`
          : 'Abrir a bandeja da mesa'
      }
      tabIndex={aberta ? -1 : 0}
      onClick={abrir}
    >
      <Dices aria-hidden="true" size={18} strokeWidth={1.8} />
      <span className="bj-fab-txt">Bandeja</span>
      {outros > 0 && (
        <span className="bj-fab-n num" aria-hidden="true">
          {outros}
        </span>
      )}
    </button>
  )
}
