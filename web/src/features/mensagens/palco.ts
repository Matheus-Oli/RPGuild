import { create } from 'zustand'
import type { FormatoDaBandeja } from '@/components/comum/bandejaDeDados'
import type { Dados3DHandle } from '@/components/comum/Dados3D'
import type { CoresDoDado } from '@/lib/corDosDados'

/** Se a biblioteca travar (sem WebGL, rede), desiste depois disso. */
const LIMITE_MS = 15000
/** Quantas cenas paradas ficam guardadas: voltar à conversa não monta tudo de novo. */
const CENAS_GUARDADAS = 80

/** Os dados parados na bandeja: a foto (data URL) e onde cada um está, na ordem da notação. */
export interface Cena {
  foto: string
  onde: { x: number; y: number }[]
}

/** O que cai na bandeja de uma mensagem. */
export interface Lance {
  /** Identifica a cena guardada. */
  chave: string
  notacao: string
  escala: number
  cores: CoresDoDado
  formato: FormatoDaBandeja
}

interface Pedido {
  lance: Lance
  /** A área dos dados na mensagem. */
  vaga: HTMLElement
  /** Null: só a foto dos dados parados. */
  animar: { sons: boolean; aoComecar: () => void } | null
  entregar: (cena: Cena) => void
  cancelado: boolean
}

/** Uma cena 3D e o elemento em que ela mora, que vai de mensagem em mensagem. */
export interface MesaDoPalco {
  dados: Dados3DHandle
  casa: HTMLElement
  /** Volta para fora da tela. */
  recolher: () => void
}

type IdDoFormato = FormatoDaBandeja['id']

interface Palco {
  /** Os formatos de bandeja que já apareceram: cada um tem a sua cena, com as próprias paredes. */
  formatos: FormatoDaBandeja[]
  /** O 3D não funciona neste navegador: as rolagens aparecem no cartão simples. */
  falhou: boolean
}

/**
 * O 3D das rolagens do chat. O navegador limita quantas cenas ficam abertas, então há uma só por
 * formato de bandeja para todas as mensagens: ela entra na mensagem que está rolando e, quando os
 * dados param, deixa uma foto no lugar. Quem a monta é o `PalcoDosDados`.
 */
export const usePalco = create<Palco>()(() => ({ formatos: [], falhou: false }))

const mesas = new Map<IdDoFormato, MesaDoPalco>()
const esperandoMesa = new Map<IdDoFormato, (mesa: MesaDoPalco) => void>()

export function registrarMesa(id: IdDoFormato, mesa: MesaDoPalco) {
  mesas.set(id, mesa)
  esperandoMesa.get(id)?.(mesa)
  esperandoMesa.delete(id)
  return () => void mesas.delete(id)
}

function mesaDo(formato: FormatoDaBandeja): Promise<MesaDoPalco> | MesaDoPalco {
  const mesa = mesas.get(formato.id)
  if (mesa) return mesa
  return new Promise((ok) => {
    esperandoMesa.set(formato.id, ok)
    if (!usePalco.getState().formatos.includes(formato))
      usePalco.setState((p) => ({ formatos: [...p.formatos, formato] }))
  })
}

const cenas = new Map<string, Cena>()
export const cenaGuardada = (chave: string) => cenas.get(chave)

function guardar(chave: string, cena: Cena) {
  cenas.delete(chave)
  cenas.set(chave, cena)
  if (cenas.size > CENAS_GUARDADAS) cenas.delete(cenas.keys().next().value ?? '')
}

function comLimite<T>(promessa: Promise<T>): Promise<T> {
  let prazo = 0
  return Promise.race([
    promessa,
    new Promise<never>((_, falha) => {
      prazo = window.setTimeout(() => falha(new Error('3D demorou')), LIMITE_MS)
    }),
  ]).finally(() => window.clearTimeout(prazo))
}

const abaAVista = () =>
  document.visibilityState === 'visible'
    ? Promise.resolve()
    : new Promise<void>((ok) =>
        document.addEventListener('visibilitychange', () => ok(), { once: true }),
      )

async function atender({ lance, vaga, animar, entregar }: Pedido) {
  const { dados, casa, recolher } = await comLimite(Promise.resolve(mesaDo(lance.formato)))
  const lancar = async (parados: boolean) => {
    await comLimite(
      dados.rolar(lance.notacao, {
        escala: lance.escala,
        cores: lance.cores,
        sons: animar?.sons ?? false,
        parados,
      }),
    )
    const foto = dados.foto()
    if (!foto) throw new Error('O 3D não desenhou os dados.')
    // decodificada antes de entrar no lugar da cena, para não piscar
    const imagem = new Image()
    imagem.src = foto
    await imagem.decode().catch(() => {})
    return { foto, onde: dados.onde() }
  }

  casa.style.width = `${vaga.clientWidth}px`
  casa.style.height = `${vaga.clientHeight}px`
  let cena: Cena
  if (animar) {
    vaga.append(casa)
    animar.aoComecar()
    // a aba foi para trás no meio: os quadros param, e a cena vai direto para o fim
    cena = await lancar(false).catch(() => lancar(true))
  } else {
    cena = await lancar(true)
  }
  guardar(lance.chave, cena)
  entregar(cena)
  if (animar) {
    // a foto já está na tela quando a cena sai
    await new Promise((ok) => window.setTimeout(ok, 60))
    recolher()
  }
}

const fila: Pedido[] = []
let atendendo = false

async function atenderFila() {
  if (atendendo) return
  atendendo = true
  while (fila.length) {
    // as fotos são rápidas: passam na frente de quem vai rolar
    const i = Math.max(
      0,
      fila.findIndex((p) => !p.animar),
    )
    if (fila[i].animar && document.visibilityState !== 'visible') {
      await abaAVista()
      continue
    }
    const [pedido] = fila.splice(i, 1)
    if (pedido.cancelado || !pedido.vaga.clientWidth) continue
    try {
      await atender(pedido)
    } catch {
      mesas.get(pedido.lance.formato.id)?.recolher()
      usePalco.setState({ falhou: true })
      fila.length = 0
    }
  }
  atendendo = false
}

/**
 * Pede a cena de uma mensagem. Rolando, `entregar` só é chamado quando os dados param. Devolve como
 * desistir; se os dados já estiverem caindo ali, a cena sai da mensagem.
 */
export function pedirCena(pedido: Omit<Pedido, 'cancelado'>) {
  const novo: Pedido = {
    ...pedido,
    entregar: (cena) => !novo.cancelado && pedido.entregar(cena),
    cancelado: false,
  }
  fila.push(novo)
  void atenderFila()
  return () => {
    novo.cancelado = true
    const mesa = mesas.get(novo.lance.formato.id)
    if (mesa && novo.vaga.contains(mesa.casa)) mesa.recolher()
  }
}
