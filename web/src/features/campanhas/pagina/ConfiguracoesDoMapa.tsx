import { useQueryClient } from '@tanstack/react-query'
import { ImageUp } from 'lucide-react'
import { useId, useRef, useState, type ChangeEvent } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { EditorDeImagem } from '@/components/comum/EditorDeImagem'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/api/formulario'
import { chaveDoMapa, mudarMapa, useMapa } from '@/lib/api/mapa'
import { enviarImagem } from '@/lib/api/uploads'
import {
  conferirImagemDoMapa,
  ImagemDoMapaRecusada,
  LADO_MENOR_MINIMO,
  prepararImagemDoMapa,
  TIPOS_DO_MAPA,
} from '@/lib/prepararImagemDoMapa'
import type { AreaDaImagem } from '@/lib/recortarImagem'
import { pathDaUrl } from '../imagens'
import { ModalConfirmar } from './ModalConfirmar'

type Etapa = 'parado' | 'preparando' | 'enviando' | 'salvando'

const TEXTO_DA_ETAPA: Record<Exclude<Etapa, 'parado'>, string> = {
  preparando: 'Preparando imagem…',
  enviando: 'Enviando imagem…',
  salvando: 'Salvando…',
}

/**
 * MAPA (só o mestre): o interruptor Mostrar mapa e a imagem. Cada mudança salva na hora. Desligar
 * só esconde a seção (a imagem e os alfinetes ficam guardados); trocar a imagem remove os alfinetes.
 */
export function ConfiguracoesDoMapa({ campanhaId }: { campanhaId: string }) {
  const queryClient = useQueryClient()
  const { data: mapa } = useMapa(campanhaId)
  const rotuloId = useId()
  const input = useRef<HTMLInputElement>(null)
  const [etapa, setEtapa] = useState<Etapa>('parado')
  const [erro, setErro] = useState<string | null>(null)
  const [confirmarTroca, setConfirmarTroca] = useState(false)
  const [editando, setEditando] = useState<{ arquivo: File; url: string } | null>(null)

  const ocupado = etapa !== 'parado' || !mapa
  const ligado = mapa?.enabled ?? false
  const imagemPath = pathDaUrl(mapa?.imageUrl ?? null)

  const salvar = async (enabled: boolean, novaImagem: string | null) => {
    const atualizado = await mudarMapa(campanhaId, { enabled, imagePath: novaImagem })
    queryClient.setQueryData(chaveDoMapa(campanhaId), atualizado)
  }

  const alternar = async () => {
    setErro(null)
    setEtapa('salvando')
    try {
      await salvar(!ligado, imagemPath)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setEtapa('parado')
    }
  }

  const mensagemDoErroDaImagem = (e: unknown) =>
    e instanceof ImagemDoMapaRecusada
      ? e.message
      : e instanceof DOMException || e instanceof TypeError
        ? 'Não foi possível ler essa imagem. Tente outra.'
        : mensagemDoErro(e)

  /** Confere o arquivo e abre o editor (recorte livre, começando na imagem inteira). */
  const aoEscolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    setErro(null)
    try {
      await conferirImagemDoMapa(arquivo)
      setEditando({ arquivo, url: URL.createObjectURL(arquivo) })
    } catch (e) {
      setErro(mensagemDoErroDaImagem(e))
    }
  }

  const aplicar = async (arquivo: File, area: AreaDaImagem) => {
    setEtapa('preparando')
    try {
      const imagem = await prepararImagemDoMapa(arquivo, area)
      setEtapa('enviando')
      const path = await enviarImagem(imagem, 'map')
      setEtapa('salvando')
      await salvar(ligado, path)
    } catch (e) {
      setErro(mensagemDoErroDaImagem(e))
    } finally {
      setEtapa('parado')
    }
  }

  const escolherImagem = () => {
    if (mapa?.imageUrl) setConfirmarTroca(true)
    else input.current?.click()
  }

  return (
    <div className="cartao flex flex-col gap-3 p-6 max-lg:p-[18px]">
      <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">MAPA</span>
      <div className="cf-regra">
        <span className="cf-regra-texto" id={rotuloId}>
          Mostrar mapa
        </span>
        <button
          type="button"
          role="switch"
          className="cf-chave"
          aria-checked={ligado}
          aria-labelledby={rotuloId}
          disabled={ocupado}
          onClick={() => void alternar()}
        />
      </div>
      <p className="m-0 text-[15px] leading-5 text-muted-foreground">
        Desligado, a seção Mapa some para todos, mas a imagem e os alfinetes ficam guardados.
      </p>

      {mapa?.imageUrl && (
        <img src={mapa.imageUrl} alt="Imagem atual do mapa" className="mp-miniatura" />
      )}

      <input
        ref={input}
        type="file"
        accept={TIPOS_DO_MAPA.join(',')}
        className="hidden"
        tabIndex={-1}
        onChange={(e) => void aoEscolher(e)}
      />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="linha" disabled={ocupado} onClick={escolherImagem}>
          <ImageUp aria-hidden="true" size={15} strokeWidth={1.8} />
          {mapa?.imageUrl ? 'TROCAR IMAGEM' : 'ENVIAR IMAGEM'}
        </Button>
        <span className="text-[13px] text-muted-foreground">
          JPG, PNG ou WebP, com pelo menos 800 px no lado menor.
        </span>
      </div>
      {etapa !== 'parado' && etapa !== 'salvando' && (
        <span role="status" className="text-[15px] text-muted-foreground">
          {TEXTO_DA_ETAPA[etapa]}
        </span>
      )}

      {ligado && !mapa?.imageUrl && etapa === 'parado' && (
        <AvisoDoFormulario tipo="erro">
          Falta a imagem do mapa: a seção só aparece para a mesa depois que você enviar uma.
        </AvisoDoFormulario>
      )}
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}

      <EditorDeImagem
        url={editando?.url ?? null}
        recorte={{ tipo: 'livre', ladoMinimo: LADO_MENOR_MINIMO }}
        onCancelar={() => setEditando(null)}
        onAplicar={(area) => {
          if (!editando) return
          setEditando(null)
          void aplicar(editando.arquivo, area)
        }}
      />
      <ModalConfirmar
        aberto={confirmarTroca}
        onFechar={() => setConfirmarTroca(false)}
        titulo="Trocar a imagem do mapa?"
        texto="Trocar a imagem remove todos os alfinetes."
        rotulo="ESCOLHER IMAGEM"
        tom="normal"
        onConfirmar={async () => {
          input.current?.click()
        }}
      />
    </div>
  )
}
