import { Link, Pause, Pencil, Play, Trash2, Upload } from 'lucide-react'
import { useRef, useState } from 'react'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarMusica,
  controlarTocador,
  enviarMusica,
  renomearMusica,
  useMusicas,
  type Musica,
  type Tocador,
} from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { megas, tempo } from '@/features/musica/tempo'
import { semAcento } from '../regras'
import { CampoDeBusca } from './Abas'
import { ModalConfirmar } from './ModalConfirmar'
import { ModalDoYoutube } from './ModalDoYoutube'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'
import { TocandoAgora } from './TocandoAgora'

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
        className={cn('mu-tocar', tocandoEsta && 'tocando')}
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
          <>
            <span className="mu-equalizador" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <Pause aria-hidden="true" size={16} strokeWidth={1.9} />
          </>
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
        <span className="flex min-w-0 flex-[1_1_160px] flex-col">
          <b className="break-words">{musica.name}</b>
          <span className="text-sm text-muted-foreground tabular-nums">
            {tempo(musica.durationMs)} · {musica.youtubeId ? 'YouTube' : megas(musica.sizeBytes)}
            {atual && tocador.repeat === 'one' && ' · repete'}
          </span>
        </span>
      )}
      {!editando && (
        <span className="flex items-center gap-1">
          {atual && <span className="mu-selo">{tocador.playing ? 'Na mesa' : 'Pausada'}</span>}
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
  const [busca, setBusca] = useState('')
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
        <div className="mu-area">
          <div className="mu-grade">
            <div className="cartao flex min-w-0 flex-col gap-4 p-6 max-lg:p-[18px]">
              {lista.length > 1 && (
                <CampoDeBusca
                  id="mu-busca"
                  rotulo="Buscar música"
                  placeholder="Buscar música"
                  valor={busca}
                  onMudar={setBusca}
                  className="min-w-0 flex-none"
                />
              )}
              {enviando && (
                <p className="m-0 text-sm text-muted-foreground" role="status">
                  Enviando "{enviando}"…
                </p>
              )}
              {!lista.length && (
                <p className="m-0 text-muted-foreground">
                  Nenhuma música ainda. Envie arquivos MP3, OGG, M4A ou WAV de até{' '}
                  {megas(dados.maxFileBytes)} ou cole um link do YouTube: o que você tocar aqui sai
                  para todos que estiverem com a campanha ou uma ficha aberta, no mesmo ponto.
                </p>
              )}
              {lista.length > 0 && !achadas.length && (
                <p className="m-0 break-words text-muted-foreground" role="status">
                  Nenhuma música com "{busca.trim()}".
                </p>
              )}
              {achadas.length > 0 && (
                <ul className="m-0 flex list-none flex-col gap-2 p-0">
                  {achadas.map((m) => (
                    <LinhaDaMusica
                      key={m.id}
                      campanhaId={detalhe.id}
                      musica={m}
                      tocador={dados.player}
                    />
                  ))}
                </ul>
              )}
              <p className="m-0 text-sm text-muted-foreground tabular-nums">
                {megas(dados.usedBytes)} de {megas(dados.limitBytes)} usados (os links do YouTube
                não contam).
              </p>
            </div>
            <TocandoAgora campanhaId={detalhe.id} dados={dados} />
          </div>
        </div>
      )}
    </Secao>
  )
}
