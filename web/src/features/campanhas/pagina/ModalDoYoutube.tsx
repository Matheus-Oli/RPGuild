import { useEffect, useRef, useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AvisoDoFormulario, Campo, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { adicionarDoYoutube } from '@/lib/api/musicas'
import { avisar } from '@/lib/avisos'
import { tempo } from '@/features/musica/tempo'
import { criarPlayer, idDoVideo } from '@/features/musica/youtube'

const NOME_MAXIMO = 120

/** O que o player conta do vídeo. */
interface DadosDoVideo {
  titulo: string
  duracaoMs: number
}

/** O player do vídeo colado: confere se ele toca fora do YouTube e lê o título e a duração. */
function Previa({
  videoId,
  onDados,
  onFalha,
}: {
  videoId: string
  onDados: (dados: DadosDoVideo) => void
  onFalha: (mensagem: string) => void
}) {
  const lugar = useRef<HTMLDivElement>(null)
  const avisos = useRef({ onDados, onFalha })
  useEffect(() => {
    avisos.current = { onDados, onFalha }
  })

  useEffect(() => {
    let espera = 0
    const desfazer = criarPlayer(lugar.current!, videoId, {
      aoFicarPronto: (player) => {
        // A duração costuma vir pronta; às vezes, só um pouco depois (ou ao dar play na prévia).
        const ler = () => {
          const video = player.getVideoData?.()
          const duracao = player.getDuration()
          if (video?.isLive)
            avisos.current.onFalha('Transmissão ao vivo não dá: ela não tem um ponto em comum.')
          else if (duracao > 0)
            avisos.current.onDados({ titulo: video?.title ?? '', duracaoMs: duracao * 1000 })
          else espera = window.setTimeout(ler, 500)
        }
        ler()
      },
      aoFalhar: (mensagem) => {
        window.clearTimeout(espera)
        avisos.current.onFalha(mensagem)
      },
    })
    return () => {
      window.clearTimeout(espera)
      desfazer()
    }
  }, [videoId])

  return <div ref={lugar} className="yt-video yt-previa" />
}

function Formulario({ campanhaId, onFechar }: { campanhaId: string; onFechar: () => void }) {
  const [link, setLink] = useState('')
  const [nome, setNome] = useState('')
  const [dados, setDados] = useState<DadosDoVideo | null>(null)
  const [falha, setFalha] = useState<string | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const videoId = idDoVideo(link)

  const trocarLink = (novo: string) => {
    if (idDoVideo(novo) !== videoId) {
      setDados(null)
      setFalha(null)
      setNome('')
    }
    setErro(null)
    setLink(novo)
  }

  const adicionar = async () => {
    if (!videoId || !dados || !nome.trim()) return
    setErro(null)
    setEnviando(true)
    try {
      await adicionarDoYoutube(campanhaId, {
        videoId,
        name: nome.trim(),
        durationMs: Math.round(dados.duracaoMs),
      })
      avisar('Música adicionada.')
      onFechar()
    } catch (e) {
      setErro(mensagemDoErro(e))
      setEnviando(false)
    }
  }

  return (
    <form
      className="relative flex flex-col gap-3.5 p-7 max-lg:p-5"
      onSubmit={(e) => {
        e.preventDefault()
        void adicionar()
      }}
    >
      <h2 id="mu-youtube-titulo" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
        Música do YouTube
      </h2>
      <Campo
        id="mu-youtube-link"
        rotulo="Link do vídeo"
        erro={
          falha ??
          (link.trim() && !videoId
            ? 'Cole o link de um vídeo do YouTube (não de playlist).'
            : undefined)
        }
        mensagem={
          videoId && !dados ? 'Conferindo o vídeo…' : dados ? tempo(dados.duracaoMs) : undefined
        }
      >
        <Entrada
          id="mu-youtube-link"
          inputMode="url"
          autoComplete="off"
          placeholder="https://www.youtube.com/watch?v=…"
          value={link}
          invalido={!!falha || (!!link.trim() && !videoId)}
          onChange={(e) => trocarLink(e.target.value)}
        />
      </Campo>
      {videoId && (
        <Previa
          key={videoId}
          videoId={videoId}
          onDados={(novos) => {
            setDados(novos)
            setNome((n) => n || novos.titulo.slice(0, NOME_MAXIMO))
          }}
          onFalha={(mensagem) => {
            setDados(null)
            setFalha(mensagem)
          }}
        />
      )}
      {dados && (
        <Campo id="mu-youtube-nome" rotulo="Nome na mesa">
          <Entrada
            id="mu-youtube-nome"
            maxLength={NOME_MAXIMO}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
        </Campo>
      )}
      <p className="m-0 text-sm leading-5 text-muted-foreground">
        Enquanto toca, o vídeo aparece numa janelinha para a mesa toda, com o título e os anúncios
        do YouTube. Ao usar, vocês aceitam os{' '}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">
          Termos do YouTube
        </a>
        .
      </p>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
        <Button type="button" variant="perigo" onClick={onFechar} disabled={enviando}>
          CANCELAR
        </Button>
        <Button type="submit" disabled={enviando || !dados || !nome.trim()}>
          {enviando ? 'ADICIONANDO…' : 'ADICIONAR'}
        </Button>
      </div>
    </form>
  )
}

/** Só o mestre: cola o link de um vídeo do YouTube e põe na lista de músicas. */
export function ModalDoYoutube({
  campanhaId,
  aberto,
  onFechar,
}: {
  campanhaId: string
  aberto: boolean
  onFechar: () => void
}) {
  return (
    <Modal
      aberto={aberto}
      onFechar={onFechar}
      rotuloId="mu-youtube-titulo"
      className="max-w-[480px]"
    >
      <AreaDeRolagem>
        {aberto && <Formulario campanhaId={campanhaId} onFechar={onFechar} />}
      </AreaDeRolagem>
    </Modal>
  )
}
