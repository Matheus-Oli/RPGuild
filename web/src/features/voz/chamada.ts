import type { EntradaNaChamada, Participante } from '@/lib/api/chamada'
import { useSessao } from '@/lib/api/session'
import { avisar, useAvisos } from '@/lib/avisos'
import {
  chamarNoSininho,
  ouvirReconexaoDoSininho,
  ouvirSininho,
  sininhoConectado,
} from '@/lib/tempo-real/sininho'
import {
  FORA,
  mudarPreferencias,
  useChamada,
  usePreferenciasDeVoz,
  volumeDe,
  type EstadoDaLigacao,
} from './estado'
import { Ligacao, type Recado } from './ligacao'
import { abrirMicrofone, MedidorDeVoz, motivoSemMicrofone, temChamadaDeVoz } from './microfone'
import { alguemFalou, ninguemFala } from './musicaComVoz'
import { SomDaVoz } from './somDaVoz'
import { tocarSomDaChamada } from './sonsDaChamada'

const MEDE_A_VOZ_MS = 100
const CONFERE_AS_LIGACOES_MS = 1000
/** Acima deste volume (0 a 1) a pessoa está falando; abaixo é ruído do microfone. */
const LIMITE_DA_FALA = 0.02
/** O contorno de quem fala não pisca entre as palavras (ms). */
const FALA_CONTINUA_MS = 400
/** Ao abrir o site, a conexão com a API pode ainda estar a caminho (ms). */
const ESPERA_DA_CONEXAO_MS = 8000
const TENTA_ENTRAR_DE_NOVO_MS = 3000
/**
 * Se a API reinicia, a lista volta vazia e cada navegador entra de novo no seu tempo: enquanto isso, quem ainda está com
 * a voz ligada não sai da chamada (ms).
 */
const TOLERANCIA_DA_VOLTA_MS = 45_000

const ERROS: Record<NonNullable<EntradaNaChamada['error']>, string> = {
  not_found: 'Você não participa mais desta campanha.',
  full: 'A chamada está cheia: cabem até 8 pessoas.',
  moved: 'Você entrou na chamada por outra aba.',
  invalid: 'Não foi possível entrar na chamada. Tente de novo.',
}

const esperar = (ms: number) => new Promise((pronto) => window.setTimeout(pronto, ms))

/** Alguém da chamada, visto daqui: a conexão com ele e o som da voz dele. */
interface Outro {
  ligacao: Ligacao
  som: SomDaVoz
}

/** A chamada em que esta aba está, do entrar ao sair. Uma por vez. */
class Chamada {
  private readonly campanhaId: string
  private readonly peerId = crypto.randomUUID()
  private readonly outros = new Map<string, Outro>()
  private readonly medidor = new MedidorDeVoz()
  private readonly falouEm = new Map<string, number>()
  private readonly desligadores: (() => void)[] = []
  /** Os recados que chegam antes da resposta de quem já está na chamada. */
  private recadosCedo: { from: string; data: string }[] | null = []
  private microfone: MediaStreamTrack | null = null
  /** O microfone estava ligado ao desligar o fone: volta junto com ele. */
  private falavaAntes = false
  private iceServers: RTCIceServer[] = []
  private lista: Participante[] = []
  private voltandoAte = 0
  private acabou = false

  constructor(campanha: { id: string; name: string }) {
    this.campanhaId = campanha.id
    useChamada.setState({
      ...FORA,
      status: 'entrando',
      campanha,
      meuPeerId: this.peerId,
    })
  }

  async entrar() {
    this.ouvirOHub()
    await this.ligarMicrofone()
    const limite = Date.now() + ESPERA_DA_CONEXAO_MS
    while (!this.acabou && !sininhoConectado() && Date.now() < limite) await esperar(200)
    if (this.acabou) return
    const entrou = await this.entrarNaSala(false).catch(() => {
      avisar(ERROS.invalid, 'erro')
      this.sair()
    })
    if (!entrou) return
    useChamada.setState({ status: 'dentro' })
    void tocarSomDaChamada('entrar')
    this.repetir(() => this.medirAsVozes(), MEDE_A_VOZ_MS)
    this.repetir(() => this.conferir(), CONFERE_AS_LIGACOES_MS)
  }

  /** Sai da chamada e solta o microfone. Quem só trocou de aba continua na chamada: sem som. */
  sair(trocouDeAba = false) {
    if (this.acabou) return
    this.acabou = true
    if (!trocouDeAba && useChamada.getState().status === 'dentro') void tocarSomDaChamada('sair')
    // Se não chegar, a API tira a pessoa quando a conexão cair.
    chamarNoSininho('LeaveCall').catch(() => undefined)
    this.desligadores.forEach((desligar) => desligar())
    for (const peerId of [...this.outros.keys()]) this.soltar(peerId)
    this.microfone?.stop()
    this.medidor.desligar()
    ninguemFala()
    atual = null
    useChamada.setState(FORA, true)
  }

  async mudarMudo(mudo: boolean) {
    // Quem só ouve pede o microfone de novo ao tocar no botão dele.
    if (!mudo && !this.microfone && !(await this.ligarMicrofone())) return
    if (this.acabou) return
    if (this.microfone) this.microfone.enabled = !mudo
    // Para falar é preciso ouvir: ligar o microfone liga o fone também.
    this.usarSom(mudo && useChamada.getState().semSom)
    useChamada.setState({ mudo })
    this.contarOMudo()
  }

  /** Desliga ou liga o fone. O microfone vai junto e volta como estava. */
  async mudarFone(semSom: boolean) {
    if (semSom) this.falavaAntes = !useChamada.getState().mudo
    this.usarSom(semSom)
    if (semSom || this.falavaAntes) await this.mudarMudo(semSom)
    else this.contarOMudo()
  }

  /** Abre o microfone das preferências e troca o que estava em uso. Devolve se conseguiu. */
  async ligarMicrofone(): Promise<boolean> {
    try {
      const faixa = await abrirMicrofone(usePreferenciasDeVoz.getState().microfone)
      if (this.acabou) {
        faixa.stop()
        return false
      }
      faixa.enabled = !useChamada.getState().mudo
      // O microfone foi desligado do aparelho: passa para o padrão, se houver.
      faixa.addEventListener('ended', () => {
        if (this.microfone === faixa) void this.ligarMicrofone()
      })
      this.usarMicrofone(faixa)
      return true
    } catch (erro) {
      if (this.acabou) return false
      avisar(motivoSemMicrofone(erro), 'erro')
      // Com um microfone funcionando, a troca que falhou não o derruba.
      if (this.microfone?.readyState !== 'live') this.usarMicrofone(null)
      return false
    }
  }

  mudarVolume(userId: string, volume: number) {
    for (const p of this.lista) {
      const outro = this.outros.get(p.peerId)
      if (!outro || p.userId !== userId) continue
      // Passar de 100% troca o caminho do som, que precisa tocar de novo.
      if (outro.som.mudarVolume(volume)) this.tocar(outro.som.audio)
    }
  }

  mudarSaida() {
    this.outros.forEach(({ som }) => this.usarSaida(som.audio))
  }

  /** Toca de novo o que o navegador segurou (precisa vir de um clique). */
  destravarSom() {
    this.outros.forEach(({ som }) => {
      som.destravar()
      if (som.audio.paused) this.tocar(som.audio)
    })
  }

  private usarSom(semSom: boolean) {
    this.outros.forEach(({ som }) => (som.audio.muted = semSom))
    useChamada.setState({ semSom })
  }

  private ouvirOHub() {
    this.desligadores.push(
      ouvirSininho('CallSignal', (recado) => {
        if (recado.campaignId !== this.campanhaId) return
        if (this.recadosCedo) this.recadosCedo.push(recado)
        else this.receber(recado.from, JSON.parse(recado.data) as Recado)
      }),
      ouvirSininho('CallChanged', ({ campaignId, participants }) => {
        if (campaignId === this.campanhaId && !this.recadosCedo) this.mudarLista(participants)
      }),
      ouvirSininho('CallEnded', ({ campaignId, reason }) => {
        if (campaignId !== this.campanhaId) return
        this.sair(reason === 'moved')
        if (reason === 'moved') avisar(ERROS.moved)
      }),
      ouvirReconexaoDoSininho(() => void this.voltar()),
    )
    const noAparelho = navigator.mediaDevices
    const mudouAparelho = () => this.mudarSaida()
    noAparelho.addEventListener('devicechange', mudouAparelho)
    this.desligadores.push(() => noAparelho.removeEventListener('devicechange', mudouAparelho))
  }

  private repetir(passo: () => void, ms: number) {
    const id = window.setInterval(passo, ms)
    this.desligadores.push(() => window.clearInterval(id))
  }

  /** Entra (ou volta) na chamada pela API. Devolve se está nela. */
  private async entrarNaSala(voltando: boolean): Promise<boolean> {
    const { mudo, semSom } = useChamada.getState()
    const { error, participants, iceServers } = await chamarNoSininho<EntradaNaChamada>(
      'JoinCall',
      this.campanhaId,
      this.peerId,
      mudo,
      semSom,
      voltando,
    )
    if (this.acabou) {
      // Desistiu enquanto a API respondia.
      if (!error && !atual) chamarNoSininho('LeaveCall').catch(() => undefined)
      return false
    }
    if (error) {
      this.sair(error === 'moved')
      avisar(ERROS[error], error === 'moved' ? 'ok' : 'erro')
      return false
    }
    this.iceServers = iceServers
    this.outros.forEach(({ ligacao }) => ligacao.mudarServidores(iceServers))
    this.mudarLista(participants)
    const cedo = this.recadosCedo ?? []
    this.recadosCedo = null
    for (const { from, data } of cedo) this.receber(from, JSON.parse(data) as Recado)
    const agora = useChamada.getState()
    if (mudo !== agora.mudo || semSom !== agora.semSom) this.contarOMudo()
    return true
  }

  /** A conexão com a API voltou (ela troca a cada renovação do login): entra de novo no mesmo lugar. */
  private async voltar() {
    if (this.recadosCedo) return
    this.voltandoAte = Date.now() + TOLERANCIA_DA_VOLTA_MS
    try {
      if (!(await this.entrarNaSala(true))) return
      // O que foi combinado durante a queda se perdeu.
      this.outros.forEach(({ ligacao }) => ligacao.ligada || ligacao.tentarDeNovo())
    } catch {
      await esperar(TENTA_ENTRAR_DE_NOVO_MS)
      // Se a conexão caiu, quem chama de novo é a próxima volta dela.
      if (!this.acabou && sininhoConectado()) void this.voltar()
    }
  }

  private contarOMudo() {
    // Sem conexão agora, vai junto quando ela voltar.
    const { mudo, semSom } = useChamada.getState()
    chamarNoSininho('SetCallMuted', mudo, semSom).catch(() => undefined)
  }

  private usarMicrofone(faixa: MediaStreamTrack | null) {
    const antigo = this.microfone
    this.microfone = faixa
    this.medidor.ouvir(faixa)
    this.outros.forEach(({ ligacao }) => ligacao.mudarMicrofone(faixa))
    antigo?.stop()
    const mudou = !faixa && !useChamada.getState().mudo
    useChamada.setState({ semMicrofone: !faixa, ...(!faixa && { mudo: true }) })
    if (mudou && useChamada.getState().status === 'dentro') this.contarOMudo()
  }

  private mudarLista(lista: Participante[]) {
    const eu = lista.some((p) => p.peerId === this.peerId)
    // A API reiniciou e outra pessoa voltou antes: a lista ainda não tem todo mundo.
    if (!eu) this.voltandoAte = Math.max(this.voltandoAte, Date.now() + TOLERANCIA_DA_VOLTA_MS)
    const esperando = Date.now() < this.voltandoAte
    const faltam = this.lista.filter(
      (p) =>
        !lista.some((q) => q.peerId === p.peerId || q.userId === p.userId) &&
        esperando &&
        (p.peerId === this.peerId || this.outros.get(p.peerId)?.ligacao.ligada),
    )
    const antes = this.lista
    this.lista = [...faltam, ...lista].sort((a, b) => a.joinedAt.localeCompare(b.joinedAt))
    this.contarQuemMudou(antes)
    for (const peerId of [...this.outros.keys()])
      if (!this.lista.some((p) => p.peerId === peerId)) this.soltar(peerId)
    for (const { peerId } of this.lista)
      if (peerId !== this.peerId && !this.outros.has(peerId)) this.ligar(peerId)
    useChamada.setState({ participantes: this.lista })
    this.contarLigacoes()
    if (faltam.length) this.listaDaApi = lista
    else this.listaDaApi = null
  }

  /** O som de quem entrou e de quem saiu. Com o fone desligado, não toca. */
  private contarQuemMudou(antes: Participante[]) {
    const { status, semSom } = useChamada.getState()
    if (status !== 'dentro' || semSom) return
    // Pela pessoa, não pela aba: quem trocou de aba não saiu.
    const falta = (p: Participante, onde: Participante[]) =>
      p.peerId !== this.peerId && !onde.some((q) => q.userId === p.userId)
    if (this.lista.some((p) => falta(p, antes))) void tocarSomDaChamada('entrar')
    if (antes.some((p) => falta(p, this.lista))) void tocarSomDaChamada('sair')
  }

  /** A última lista da API, enquanto a daqui ainda espera alguém voltar. */
  private listaDaApi: Participante[] | null = null

  private ligar(peerId: string): Outro {
    const som = new SomDaVoz()
    som.audio.muted = useChamada.getState().semSom
    this.usarSaida(som.audio)
    const ligacao = new Ligacao({
      oferece: this.peerId < peerId,
      iceServers: this.iceServers,
      microfone: this.microfone,
      enviar: (recado) => {
        chamarNoSininho('SignalCall', peerId, JSON.stringify(recado)).catch(() => undefined)
      },
      aoOuvir: (voz) => {
        const pessoa = this.lista.find((p) => p.peerId === peerId)
        if (pessoa) som.mudarVolume(volumeDe(pessoa.userId))
        som.usarVoz(voz)
        this.tocar(som.audio)
      },
      aoMudar: () => this.contarLigacoes(),
    })
    const outro = { ligacao, som }
    this.outros.set(peerId, outro)
    return outro
  }

  private soltar(peerId: string) {
    const outro = this.outros.get(peerId)
    if (!outro) return
    this.outros.delete(peerId)
    this.falouEm.delete(peerId)
    outro.ligacao.fechar()
    outro.som.fechar()
  }

  private receber(de: string, recado: Recado) {
    let outro = this.outros.get(de)
    // O recado pode chegar antes da lista. Uma ligação refeita do outro lado também recomeça aqui.
    if (outro?.ligacao.outra && recado.tipo !== 'candidato' && outro.ligacao.outra !== recado.de) {
      this.soltar(de)
      outro = undefined
    }
    if (!outro && recado.tipo === 'candidato') return
    outro ??= this.ligar(de)
    outro.ligacao.receber(recado)
  }

  private usarSaida(audio: HTMLAudioElement) {
    const { saida } = usePreferenciasDeVoz.getState()
    // O aparelho escolhido pode não estar ligado: sai pelo padrão até ele voltar.
    if ('setSinkId' in audio) audio.setSinkId(saida).catch(() => audio.setSinkId(''))
  }

  private tocar(audio: HTMLAudioElement) {
    audio
      .play()
      .then(() => useChamada.setState({ somBloqueado: false }))
      .catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'NotAllowedError')
          useChamada.setState({ somBloqueado: true })
      })
  }

  private contarLigacoes() {
    const ligacoes: Record<string, EstadoDaLigacao> = {}
    this.outros.forEach(({ ligacao }, peerId) => (ligacoes[peerId] = ligacao.estado))
    useChamada.setState({ ligacoes })
  }

  private conferir() {
    this.outros.forEach(({ ligacao }) => ligacao.conferir())
    if (this.listaDaApi) this.mudarLista(this.listaDaApi)
  }

  medirAsVozes() {
    const agora = Date.now()
    if (!useChamada.getState().mudo && this.medidor.nivel > LIMITE_DA_FALA)
      this.falouEm.set(this.peerId, agora)
    this.outros.forEach(({ ligacao }, peerId) => {
      if (ligacao.nivel <= LIMITE_DA_FALA) return
      this.falouEm.set(peerId, agora)
      if (!useChamada.getState().semSom) alguemFalou()
    })
    const falando = [...this.falouEm]
      .filter(([, quando]) => agora - quando < FALA_CONTINUA_MS)
      .map(([peerId]) => peerId)
    const antes = useChamada.getState().falando
    if (falando.length !== antes.size || falando.some((id) => !antes.has(id)))
      useChamada.setState({ falando: new Set(falando) })
  }
}

let atual: Chamada | null = null

/** Entra na chamada da campanha (e sai da outra, se estava em alguma). Precisa vir de um clique. */
export function entrarNaChamada(campanha: { id: string; name: string }): void {
  if (!temChamadaDeVoz()) {
    avisar(
      'Este navegador não faz chamada de voz. Tente pelo Chrome, Edge, Firefox ou Safari.',
      'erro',
    )
    return
  }
  if (atual && useChamada.getState().campanha?.id === campanha.id) {
    useChamada.setState({ expandida: true })
    return
  }
  // O convite para entrar já foi atendido.
  useAvisos.getState().fechar()
  atual?.sair()
  atual = new Chamada({ id: campanha.id, name: campanha.name })
  void atual.entrar()
}

export const sairDaChamada = () => atual?.sair()

export async function alternarMudo(): Promise<void> {
  const chamada = atual
  if (!chamada) return
  const mudo = !useChamada.getState().mudo
  await chamada.mudarMudo(mudo)
  // Sem microfone liberado, continua mudo e não toca.
  if (atual === chamada && useChamada.getState().mudo === mudo)
    void tocarSomDaChamada(mudo ? 'desligar-microfone' : 'ligar-microfone')
}

export function alternarFone(): void {
  if (!atual) return
  const semSom = !useChamada.getState().semSom
  void atual.mudarFone(semSom)
  void tocarSomDaChamada(semSom ? 'desligar-fone' : 'ligar-fone')
}

/** Acende quem fala e abaixa a música. A chamada já faz isso sozinha enquanto a aba está à vista. */
export const medirAsVozes = () => atual?.medirAsVozes()

export const destravarSom = () => atual?.destravarSom()

export function escolherMicrofone(microfone: string): void {
  mudarPreferencias({ microfone })
  void atual?.ligarMicrofone()
}

export function escolherSaida(saida: string): void {
  mudarPreferencias({ saida })
  atual?.mudarSaida()
}

export function mudarVolumeDe(userId: string, volume: number): void {
  mudarPreferencias({
    volumes: { ...usePreferenciasDeVoz.getState().volumes, [userId]: volume },
  })
  atual?.mudarVolume(userId, volume)
}

// Ao sair da conta, a chamada acaba.
useSessao.subscribe((sessao) => {
  if (sessao.status === 'anonimo') sairDaChamada()
})
