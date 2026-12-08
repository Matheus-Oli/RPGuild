import { useEffect, useRef, useState, type ChangeEvent } from 'react'
import { recortarNaProporcao, TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'
import type { FormatoDaImagem, ImagemNoForm } from './imagens'

/**
 * O input de arquivo escondido e o recorte no formato (capa 4:3, banner 3:1). `abrir` abre a
 * janela de escolha; a imagem recortada chega em `onEscolhida`.
 */
export function useSeletorDeImagem(
  formato: FormatoDaImagem,
  onEscolhida: (estado: ImagemNoForm) => void,
) {
  const input = useRef<HTMLInputElement>(null)
  const [erro, setErro] = useState<string | null>(null)

  const aoEscolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    if (!TIPOS_DE_IMAGEM.includes(arquivo.type)) {
      setErro('Use uma imagem PNG, JPEG, WebP ou GIF.')
      return
    }
    try {
      const imagem = await recortarNaProporcao(arquivo, formato.proporcao, formato.largura)
      setErro(null)
      onEscolhida({ tipo: 'nova', imagem, url: URL.createObjectURL(imagem) })
    } catch {
      setErro('Não foi possível ler essa imagem. Tente outra.')
    }
  }

  const elemento = (
    <input
      ref={input}
      type="file"
      accept={TIPOS_DE_IMAGEM.join(',')}
      className="hidden"
      tabIndex={-1}
      onChange={(e) => void aoEscolher(e)}
    />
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
