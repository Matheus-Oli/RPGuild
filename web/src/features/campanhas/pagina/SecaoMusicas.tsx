import {
  Link,
  Pause,
  Pencil,
  Play,
  Repeat1,
  SkipForward,
  Square,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarMusica,
  controlarTocador,
  enviarMusica,
  pontoAtual,
  renomearMusica,
  useMusicas,
  type Musica,
  type MusicasDaCampanha,
  type Tocador,
} from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { ControleDeVolume } from '@/features/musica/ControleDeVolume'
import { megas, tempo } from '@/features/musica/tempo'
import { ModalConfirmar } from './ModalConfirmar'
import { ModalDoYoutube } from './ModalDoYoutube'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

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

/** O ponto da música, atualizado na tela a cada meio segundo enquanto toca. */
function usePontoNaTela(tocador: Tocador | undefined) {
  const [, setTique] = useState(0)
  useEffect(() => {
    if (!tocador?.playing) return
    const id = window.setInterval(() => setTique((n) => n + 1), 500)
    return () => window.clearInterval(id)
  }, [tocador])
  return tocador?.track ? pontoAtual(tocador) : 0
}

function TocandoAgora({ campanhaId, dados }: { campanhaId: string; dados: MusicasDaCampanha }) {
  const t = dados.player
  const ponto = usePontoNaTela(t)
  const [arrastando, setArrastando] = useState<number | null>(null)
  const musica = t.track
  const lista = dados.tracks

  const mandar = (pedido: Parameters<typeof controlarTocador>[1]) =>
    void controlarTocador(campanhaId, pedido).catch((e: unknown) =>
      avisar(mensagemDoErro(e), 'erro'),
    )

  const proxima = () => {
    if (!lista.length) return
    const i = lista.findIndex((m) => m.id === musica?.id)
    mandar({
      trackId: lista[(i + 1) % lista.length].id,
      playing: true,
      positionMs: 0,
      repeat: t.repeat,
    })
  }

  if (!musica)
    return (
      <div className="mu-agora vazio">
        <span className="text-muted-foreground">
          Nada tocando. Clique em ▶ numa música da lista para tocar para a mesa toda.
        </span>
      </div>
    )

  return (
    <div className="mu-agora">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
          {t.playing ? 'TOCANDO PARA A MESA' : 'PAUSADA'}
        </span>
        <b className="min-w-0 break-words">{musica.name}</b>
      </div>
      <div className="mu-progresso">
        <span className="tabular-nums">{tempo(arrastando ?? ponto)}</span>
        <input
          type="range"
          className="mu-barra"
          min={0}
          max={musica.durationMs}
          step={1000}
          value={arrastando ?? ponto}
          aria-label="Ponto da música (para todos)"
          aria-valuetext={tempo(arrastando ?? ponto)}
          onChange={(e) => setArrastando(Number(e.target.value))}
          onPointerUp={() => {
            if (arrastando === null) return
            mandar({
              trackId: musica.id,
              playing: t.playing,
              positionMs: arrastando,
              repeat: t.repeat,
            })
            setArrastando(null)
          }}
          onKeyUp={() => {
            if (arrastando === null) return
            mandar({
              trackId: musica.id,
              playing: t.playing,
              positionMs: arrastando,
              repeat: t.repeat,
            })
            setArrastando(null)
          }}
        />
        <span className="tabular-nums">{tempo(musica.durationMs)}</span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="linha"
          onClick={() => mandar({ trackId: musica.id, playing: !t.playing, repeat: t.repeat })}
        >
          {t.playing ? (
            <Pause aria-hidden="true" size={15} strokeWidth={1.8} />
          ) : (
            <Play aria-hidden="true" size={15} strokeWidth={1.8} />
          )}
          {t.playing ? 'PAUSAR' : 'CONTINUAR'}
        </Button>
        <Button
          type="button"
          size="linha"
          onClick={() => mandar({ trackId: null, playing: false, repeat: t.repeat })}
        >
          <Square aria-hidden="true" size={14} strokeWidth={1.8} />
          PARAR
        </Button>
        <Button type="button" size="linha" disabled={lista.length < 2} onClick={proxima}>
          <SkipForward aria-hidden="true" size={15} strokeWidth={1.8} />
          PRÓXIMA
        </Button>
        <button
          type="button"
          className={cn('mu-alternar', t.repeat === 'one' && 'ligado')}
          aria-pressed={t.repeat === 'one'}
          title={
            t.repeat === 'one'
              ? 'Repetindo esta música. Clique para seguir a lista.'
              : 'Seguindo a lista. Clique para repetir só esta música.'
          }
          onClick={() =>
            mandar({
              trackId: musica.id,
              playing: t.playing,
              repeat: t.repeat === 'one' ? 'all' : 'one',
            })
          }
        >
          <Repeat1 aria-hidden="true" size={15} strokeWidth={1.8} />
          Repetir esta música
        </button>
        <span className="ml-auto max-sm:ml-0">
          <ControleDeVolume />
        </span>
      </div>
    </div>
  )
}

function LinhaDaMusica({
  campanhaId,
  musica,
  tocador,
}: {
  campanhaId: string
  musica: Musica
  tocador: Tocador
}) {
  const [editando, setEditando] = useState(false)
  const [nome, setNome] = useState(musica.name)
  const [apagando, setApagando] = useState(false)
  const atual = tocador.track?.id === musica.id
  const tocandoEsta = atual && tocador.playing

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
        className="mu-tocar"
        aria-label={tocandoEsta ? `Pausar ${musica.name}` : `Tocar ${musica.name} para a mesa`}
        title={tocandoEsta ? 'Pausar' : 'Tocar para a mesa'}
        onClick={() =>
          void controlarTocador(campanhaId, {
            trackId: musica.id,
            playing: !tocandoEsta,
            repeat: tocador.repeat,
          }).catch((e: unknown) => avisar(mensagemDoErro(e), 'erro'))
        }
      >
        {tocandoEsta ? (
          <Pause aria-hidden="true" size={16} strokeWidth={1.9} />
        ) : (
          <Play aria-hidden="true" size={16} strokeWidth={1.9} />
        )}
      </button>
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
        <span className="flex min-w-0 flex-auto flex-col">
          <b className="break-words">{musica.name}</b>
          <span className="text-sm text-muted-foreground tabular-nums">
            {tempo(musica.durationMs)} · {musica.youtubeId ? 'YouTube' : megas(musica.sizeBytes)}
          </span>
        </span>
      )}
      {!editando && (
        <span className="flex gap-1">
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
        <div className="cartao flex flex-col gap-4 p-6 max-lg:p-[18px]">
          <TocandoAgora campanhaId={detalhe.id} dados={dados} />
          {enviando && (
            <p className="m-0 text-sm text-muted-foreground" role="status">
              Enviando "{enviando}"…
            </p>
          )}
          {lista.length ? (
            <ul className="m-0 flex list-none flex-col gap-2 p-0">
              {lista.map((m) => (
                <LinhaDaMusica
                  key={m.id}
                  campanhaId={detalhe.id}
                  musica={m}
                  tocador={dados.player}
                />
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted-foreground">
              Nenhuma música ainda. Envie arquivos MP3, OGG, M4A ou WAV de até{' '}
              {megas(dados.maxFileBytes)} ou cole um link do YouTube: o que você tocar aqui sai para
              todos que estiverem com a campanha ou uma ficha aberta, no mesmo ponto.
            </p>
          )}
          <p className="m-0 text-sm text-muted-foreground tabular-nums">
            {megas(dados.usedBytes)} de {megas(dados.limitBytes)} usados (os links do YouTube não
            contam). Cada jogador controla o próprio volume e pode mutar.
          </p>
        </div>
      )}
    </Secao>
  )
}
