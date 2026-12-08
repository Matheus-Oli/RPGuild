import { enviarImagem } from '@/lib/api/uploads'

/** Capa: aparece no card da campanha (4:3). */
export const CAPA = { tipo: 'cover', proporcao: 4 / 3, largura: 1200, redondo: false } as const
/** Banner: topo da página da campanha (3:1). */
export const BANNER = { tipo: 'banner', proporcao: 3, largura: 2400, redondo: false } as const

/** Retrato da ficha: quadrado, como a foto do perfil (máscara redonda no editor). */
export const RETRATO = { tipo: 'portrait', proporcao: 1, largura: 512, redondo: true } as const

export type FormatoDaImagem = typeof CAPA | typeof BANNER | typeof RETRATO

/** A imagem como está no formulário: a salva, uma nova (já recortada, ou o GIF como veio) ou removida. */
export type ImagemNoForm =
  { tipo: 'salva' } | { tipo: 'nova'; imagem: Blob; url: string } | { tipo: 'removida' }

/**
 * O path de uma imagem do Storage a partir da URL pública
 * (`.../storage/v1/object/public/{bucket}/{path}`). O detalhe da campanha só traz a URL, e o `PUT`
 * precisa do path para manter a imagem.
 */
export function pathDaUrl(url: string | null): string | null {
  if (!url) return null
  const achado = /\/object\/public\/[^/]+\/(.+)$/.exec(new URL(url).pathname)
  return achado ? decodeURIComponent(achado[1]) : null
}

/** Sobe a imagem nova (se houver) e devolve o path que vai para a API. */
export async function pathParaSalvar(
  estado: ImagemNoForm,
  formato: FormatoDaImagem,
  urlSalva: string | null,
): Promise<string | null> {
  if (estado.tipo === 'removida') return null
  if (estado.tipo === 'salva') return pathDaUrl(urlSalva)
  return enviarImagem(estado.imagem, formato.tipo)
}
