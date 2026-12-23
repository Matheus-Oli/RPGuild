import {
  Headphones,
  Layers,
  Link,
  Pause,
  Pencil,
  Play,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarMusica,
  enviarMusica,
  pararPorCima,
  renomearMusica,
  tocarPorCima,
  useMusicas,
  type Musica,
  type Tocador,
} from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { CapaDaMusica } from '@/features/musica/CapaDaMusica'
import { useSonsPorCima } from '@/features/musica/sonsPorCima'
import { megas, tempo } from '@/features/musica/tempo'
import { semAcento } from '../regras'
import { CampoDeBusca } from './Abas'
import { BarraDoPlayer } from './BarraDoPlayer'
import { ModalConfirmar } from './ModalConfirmar'
import { ModalDoYoutube } from './ModalDoYoutube'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'
import { PreviaDaMusica } from './PreviaDaMusica'
import { useControleDoTocador, type ControleDoTocador } from './useControleDoTocador'

const TIPOS_ACEITOS = '.mp3,.ogg,.oga,.opus,.m4a,.wav,audio/mpeg,audio/ogg,audio/mp4,audio/wav'

/** A duração do arquivo, lida pelo próprio navegador antes de enviar. */
function lerDuracao(arquivo: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(arquivo)
    const audio = new Audio()
    const fim = () => URL.revokeObjectURL(url)
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => {
      fim()
      if (Number.isFinite(audio.duration) && audio.duration > 0) resolve(audio.duration * 1000)
      else reject(new Error('sem duração'))
    }
    audio.onerror = () => {
      fim()
      reject(new Error('não é áudio'))
    }
    audio.src = url
  })
}

const nomeDoArquivo = (arquivo: File) =>
  arquivo.name
    .replace(/\.[^.]+$/, '')
    .replace(/[_]+/g, ' ')
    .trim()
    .slice(0, 120) || 'Música'

function LinhaDaMusica({
  campanhaId,
  numero,
  controle,
  musica,
  tocador,
  ouvindo,
  onOuvir,
}: {
  campanhaId: string
  numero: number
  controle: ControleDoTocador
  musica: Musica
  tocador: Tocador
  /** O mestre ouve esta, só ele. */
  ouvindo: boolean
  onOuvir: (id: string | null) => void
}) {
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState(musica.name)
  const [apagando, setApagando] = useState(false)
  const atual = tocador.track?.id === musica.id
  const tocandoEsta = atual && tocador.playing
  const porCima = useSonsPorCima(tocador).some((s) => s.track.id === musica.id)

  const salvar = async () => {
    const limpo = nome.trim()
    if (!limpo) return
    try {
      await renomearMusica(campanhaId, musica.id, limpo)
      setEditando(false)
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    }
  }

  return (
    <li className={cn('mu-linha', atual && 'atual')}>
      <button
        type="button"
        className="mu-numero"
        aria-label={tocandoEsta ? `Pausar ${musica.name}` : `Tocar ${musica.name} para a mesa`}
        title={tocandoEsta ? 'Pausar' : 'Tocar para a mesa'}
        onClick={() => {
          // Quem põe na mesa quer ouvir a mesa.
          onOuvir(null)
          void controle.mandar({ trackId: musica.id, playing: !tocandoEsta })
        }}
      >
        {tocandoEsta ? (
          <Volume2 className="em-repouso" aria-hidden="true" size={17} strokeWidth={1.9} />
        ) : (
          <span className="em-repouso">{numero}</span>
        )}
        {tocandoEsta ? (
          <Pause className="ao-passar" aria-hidden="true" size={16} fill="currentColor" />
        ) : (
          <Play className="ao-passar" aria-hidden="true" size={16} fill="currentColor" />
        )}
      </button>
      <CapaDaMusica />
      {editando ? (
        <form
          className="flex min-w-0 flex-auto flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            void salvar()
          }}
        >
          <Entrada
            className="min-w-0 flex-auto"
            maxLength={120}
            value={nome}
            aria-label="Nome da música"
            autoFocus
            onChange={(e) => setNome(e.target.value)}
          />
          <Button type="submit" size="linha" disabled={!nome.trim()}>
            SALVAR
          </Button>
          <Button
            type="button"
            size="linha"
            onClick={() => {
              setNome(musica.name)
              setEditando(false)
            }}
          >
            CANCELAR
          </Button>
        </form>
      ) : (
        <>
          <span className="mu-linha-nome">
            <b className="mu-corta" title={musica.name}>
              {musica.name}
            </b>
            <span>
              <span className="mu-tempo-curto">{tempo(musica.durationMs)} · </span>
              {musica.youtubeId ? 'YouTube' : megas(musica.sizeBytes)}
              {atual && !tocador.playing && ' · pausada'}
              {atual && tocador.repeat === 'one' && ' · repetindo'}
            </span>
          </span>
          <span className="mu-linha-acoes">
            <button
              type="button"
              className={cn('mu-icone', ouvindo && 'ligado')}
              aria-pressed={ouvindo}
              aria-label={`Ouvir ${musica.name} só você`}
              title={ouvindo ? 'Parar de ouvir' : 'Ouvir só você'}
              onClick={() => onOuvir(ouvindo ? null : musica.id)}
            >
              <Headphones aria-hidden="true" size={16} strokeWidth={1.8} />
            </button>
            {!musica.youtubeId && (!atual || porCima) && (
              <button
                type="button"
                className={cn('mu-icone', porCima && 'ligado')}
                aria-pressed={porCima}
                aria-label={`Tocar ${musica.name} por cima`}
                title={porCima ? 'Parar de tocar por cima' : 'Tocar por cima da principal'}
                onClick={() =>
                  void controle.aplicar(
                    porCima
                      ? pararPorCima(campanhaId, musica.id)
                      : tocarPorCima(campanhaId, musica.id, { volume: 60, loop: true }),
                  )
                }
              >
                <Layers aria-hidden="true" size={16} strokeWidth={1.8} />
              </button>
            )}
            <button
              type="button"
              className="mu-icone"
              aria-label={`Renomear ${musica.name}`}
              title="Renomear"
              onClick={() => setEditando(true)}
            >
              <Pencil aria-hidden="true" size={15} strokeWidth={1.8} />
            </button>
            <button
              type="button"
              className="mu-icone perigo"
              aria-label={`Apagar ${musica.name}`}
              title="Apagar"
              onClick={() => setApagando(true)}
            >
              <Trash2 aria-hidden="true" size={15} strokeWidth={1.8} />
            </button>
          </span>
          <span className="mu-linha-tempo">{tempo(musica.durationMs)}</span>
        </>
      )}
      <ModalConfirmar
        aberto={apagando}
        onFechar={() => setApagando(false)}
        titulo="Apagar a música?"
        texto={
          atual
            ? `"${musica.name}" está na mesa agora: ela para para todos e sai da lista.`
            : `"${musica.name}" sai da lista da campanha.`
        }
        rotulo="APAGAR"
        onConfirmar={() =>
          apagarMusica(campanhaId, musica.id).then(() => avisar('Música apagada.'))
        }
      />
    </li>
  )
}

/**
 * Só o mestre: as músicas da campanha e o tocador da mesa. O que ele toca aqui sai para todos que
 * estão com a campanha (ou uma ficha dela) aberta, no mesmo ponto.
 */
export function SecaoMusicas({
  detalhe,
  aberta,
  onAlternar,
}: {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}) {
  const musicas = useMusicas(detalhe.id)
  const entrada = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState<string | null>(null)
  const [doYoutube, setDoYoutube] = useState(false)
  const dados = musicas.data
  const lista = dados?.tracks ?? []
  const controle = useControleDoTocador(detalhe.id, dados)
  const [busca, setBusca] = useState('')
  const [previaId, setPreviaId] = useState<string | null>(null)
  const previa = lista.find((m) => m.id === previaId)
  const termo = semAcento(busca.trim())
  const achadas = lista.filter((m) => semAcento(m.name).includes(termo))

  const enviar = async (arquivos: File[]) => {
    if (!dados) return
    let usado = dados.usedBytes
    for (const arquivo of arquivos) {
      if (arquivo.size > dados.maxFileBytes) {
        avisar(`"${arquivo.name}" passa de ${megas(dados.maxFileBytes)}.`, 'erro')
        continue
      }
      if (usado + arquivo.size > dados.limitBytes) {
        avisar(
          `Sem espaço para "${arquivo.name}": as músicas da campanha somam até ${megas(dados.limitBytes)}.`,
          'erro',
        )
        continue
      }
      setEnviando(arquivo.name)
      try {
        const duracao = await lerDuracao(arquivo)
        await enviarMusica(detalhe.id, arquivo, nomeDoArquivo(arquivo), duracao)
        usado += arquivo.size
      } catch (e) {
        avisar(
          e instanceof Error && !('problem' in e)
            ? `"${arquivo.name}" não parece ser um arquivo de áudio.`
            : mensagemDoErro(e),
          'erro',
        )
      }
    }
    setEnviando(null)
  }

  return (
    <Secao
      id="musicas"
      titulo="Músicas"
      aberta={aberta}
      onAlternar={onAlternar}
      info={lista.length ? lista.length : undefined}
      acoes={
        <>
          <input
            ref={entrada}
            type="file"
            accept={TIPOS_ACEITOS}
            multiple
            hidden
            onChange={(e) => {
              const arquivos = [...(e.target.files ?? [])]
              e.target.value = ''
              void enviar(arquivos)
            }}
          />
          <Button
            type="button"
            size="linha"
            disabled={!dados || enviando !== null}
            onClick={() => entrada.current?.click()}
          >
            <Upload aria-hidden="true" size={15} strokeWidth={1.8} />
            {enviando ? 'ENVIANDO…' : 'ENVIAR MÚSICA'}
          </Button>
          <Button type="button" size="linha" disabled={!dados} onClick={() => setDoYoutube(true)}>
            <Link aria-hidden="true" size={15} strokeWidth={1.8} />
            LINK DO YOUTUBE
          </Button>
          <ModalDoYoutube
            campanhaId={detalhe.id}
            aberto={doYoutube}
            onFechar={() => setDoYoutube(false)}
          />
        </>
      }
    >
      {musicas.isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {musicas.isError && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar as músicas.{' '}
          <button type="button" className="bj-link" onClick={() => void musicas.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {dados && (
        <div className="mu-area cartao">
          <header className="mu-topo">
            {detalhe.coverUrl ? (
              <img className="mu-topo-capa" src={detalhe.coverUrl} alt="" />
            ) : (
              <CapaDaMusica className="mu-topo-capa" />
            )}
            <div className="min-w-0">
              <span className="text-sm">Trilha sonora</span>
              <h3 className="mu-topo-nome font-cinzel">{detalhe.name}</h3>
              <p className="m-0 text-sm text-muted-foreground tabular-nums">
                {lista.length === 1 ? '1 música' : `${lista.length} músicas`}
                {lista.length > 0 && `, ${tempo(lista.reduce((s, m) => s + m.durationMs, 0))}`}
                {' · '}
                {megas(dados.usedBytes)} de {megas(dados.limitBytes)} usados
              </p>
            </div>
          </header>
          {lista.length > 0 && (
            <div className="mu-acoes">
              <button
                type="button"
                className="mu-tocar grande"
                aria-label={dados.player.playing ? 'Pausar a trilha' : 'Tocar a trilha'}
                title={dados.player.playing ? 'Pausar' : 'Tocar para a mesa'}
                onClick={controle.tocarOuPausar}
              >
                {dados.player.playing ? (
                  <Pause aria-hidden="true" size={24} fill="currentColor" />
                ) : (
                  <Play aria-hidden="true" size={24} fill="currentColor" />
                )}
              </button>
              {lista.length > 1 && (
                <CampoDeBusca
                  id="mu-busca"
                  rotulo="Buscar na trilha"
                  placeholder="Buscar na trilha"
                  valor={busca}
                  onMudar={setBusca}
                  className="ml-auto min-w-0 flex-[0_1_280px]"
                />
              )}
            </div>
          )}
          {enviando && (
            <p className="mu-aviso" role="status">
              Enviando "{enviando}"…
            </p>
          )}
          {!lista.length && (
            <p className="mu-aviso">
              Nenhuma música ainda. Envie arquivos MP3, OGG, M4A ou WAV de até{' '}
              {megas(dados.maxFileBytes)} ou cole um link do YouTube: o que você tocar aqui sai para
              todos que estiverem com a campanha ou uma ficha aberta, no mesmo ponto.
            </p>
          )}
          {lista.length > 0 && !achadas.length && (
            <p className="mu-aviso break-words" role="status">
              Nenhuma música com "{busca.trim()}".
            </p>
          )}
          {achadas.length > 0 && (
            <ol className="mu-lista">
              {achadas.map((m) => (
                <LinhaDaMusica
                  key={m.id}
                  campanhaId={detalhe.id}
                  numero={lista.indexOf(m) + 1}
                  controle={controle}
                  musica={m}
                  tocador={dados.player}
                  ouvindo={m.id === previaId}
                  onOuvir={setPreviaId}
                />
              ))}
            </ol>
          )}
          <BarraDoPlayer
            campanhaId={detalhe.id}
            tocador={dados.player}
            lista={lista}
            controle={controle}
          >
            {previa && (
              <PreviaDaMusica
                key={previa.id}
                musica={previa}
                onParar={() => setPreviaId(null)}
                onTocar={() => {
                  setPreviaId(null)
                  void controle.mandar({ trackId: previa.id, playing: true, positionMs: 0 })
                }}
              />
            )}
          </BarraDoPlayer>
        </div>
      )}
    </Secao>
  )
}
