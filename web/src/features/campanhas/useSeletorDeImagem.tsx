import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { EditorDeImagem } from '@/components/comum/EditorDeImagem'
import { LIMITE_DA_IMAGEM } from '@/lib/api/uploads'
import { recortarArea, TIPOS_DE_IMAGEM, type AreaDaImagem } from '@/lib/recortarImagem'
import type { ImagemNoForm } from './imagens'

/** O recorte de uma imagem: proporção, largura final e máscara redonda no editor. */
interface FormatoDoRecorte {
  proporcao: number
  largura: number
  redondo: boolean
}

/**
 * O input de arquivo escondido e o editor "Ajustar imagem" no formato (capa 4:3, banner 3:1,
 * retrato e foto de perfil quadrados). `abrir` abre a janela de escolha; a imagem recortada chega
 * em `onEscolhida`. GIF pula o editor e chega como veio, animado.
 */
export function useSeletorDeImagem(
  formato: FormatoDoRecorte,
  onEscolhida: (estado: ImagemNoForm) => void,
) {
  const input = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)
  const [editando, setEditando] = useState<{ arquivo: File; url: string } | null>(null)

  const aoEscolher = (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    if (!TIPOS_DE_IMAGEM.includes(arquivo.type)) {
      setErro('Use uma imagem PNG, JPEG, WebP ou GIF.')
      return
    }
    if (arquivo.type === 'image/gif') {
      if (arquivo.size > LIMITE_DA_IMAGEM) {
        setErro('A imagem passa de 5 MB. Escolha uma menor.')
        return
      }
      setErro(null)
      onEscolhida({ tipo: 'nova', imagem: arquivo, url: URL.createObjectURL(arquivo) })
      return
    }
    setEditando({ arquivo, url: URL.createObjectURL(arquivo) })
  }

  const aplicar = async (area: AreaDaImagem) => {
    if (!editando) return
    setEditando(null)
    try {
      const imagem = await recortarArea(editando.arquivo, area, formato.proporcao, formato.largura)
      setErro(null)
      onEscolhida({ tipo: 'nova', imagem, url: URL.createObjectURL(imagem) })
    } catch {
      setErro('Não foi possível ler essa imagem. Tente outra.')
    }
  }

  const elemento = (
    <>
      <input
        ref={input}
        type="file"
        accept={TIPOS_DE_IMAGEM.join(',')}
        className="hidden"
        tabIndex={-1}
        onChange={aoEscolher}
      />
      <EditorDeImagem
        url={editando?.url ?? null}
        recorte={{ tipo: 'fixo', proporcao: formato.proporcao, redondo: formato.redondo }}
        onCancelar={() => setEditando(null)}
        onAplicar={(area) => void aplicar(area)}
      />
    </>
  )

  return { abrir: () => input.current?.click(), elemento, erro }
}

/** A prévia da imagem nova vive enquanto ela estiver no formulário. */
export function usePreviaDaImagem(estado: ImagemNoForm, urlSalva: string | null): string | null {
  useEffect(() => {
    if (estado.tipo !== 'nova') return
    const url = estado.url
    return () => URL.revokeObjectURL(url)
  }, [estado])

  if (estado.tipo === 'nova') return estado.url
  return estado.tipo === 'salva' ? urlSalva : null
}
