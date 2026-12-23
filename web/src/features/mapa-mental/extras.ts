import type { ArvoreDeDocumentos, NoDaArvore, NoDeDocumento } from '@/lib/api/documentos'
import { mensagemDoErro } from '@/lib/api/formulario'
import { LINK_MAXIMO, type ImagemDoMapaMental } from '@/lib/api/mapasMentais'
import { isApiError } from '@/lib/api/problem'
import { subirImagem } from '@/lib/api/uploads'
import { avisar } from '@/lib/avisos'
import { FotoRecusada, prepararFoto } from '@/lib/prepararFoto'
import { urlValida } from '../documentos/regras'

const LINK_DO_SITE = /^\/campanhas\/[0-9a-f-]{36}\/(fichas|documentos)\/[0-9a-f-]{36}$/

export const linkDaFicha = (campanhaId: string, id: string) =>
  `/campanhas/${campanhaId}/fichas/${id}`
export const linkDoDocumento = (campanhaId: string, id: string) =>
  `/campanhas/${campanhaId}/documentos/${id}`

export const linkServe = (link: string) => LINK_DO_SITE.test(link) || /^https?:\/\//i.test(link)

/** O que a pessoa colou, no formato da API; null se não for um link. */
export function lerLink(texto: string): string | null {
  const url = urlValida(texto)
  if (!url || url.length > LINK_MAXIMO) return null
  const { origin, pathname } = new URL(url)
  // Uma página do próprio site fica sem o domínio: continua valendo se ele mudar.
  return origin === window.location.origin && LINK_DO_SITE.test(pathname) ? pathname : url
}

/** O nome do link na tela. `nomes`: as fichas e os documentos que esta pessoa pode ver. */
export function nomeDoLink(link: string, nomes: ReadonlyMap<string, string>): string {
  const doSite = LINK_DO_SITE.exec(link)
  if (doSite) return nomes.get(link) ?? (doSite[1] === 'fichas' ? 'Uma ficha' : 'Um documento')
  try {
    const { hostname, pathname } = new URL(link)
    return hostname.replace(/^www\./, '') + (pathname === '/' ? '' : pathname)
  } catch {
    return link
  }
}

/** Os documentos que a pessoa vê (os dela, de dentro das pastas, e os dos outros). */
export function documentosDaArvore(arvore: ArvoreDeDocumentos | undefined): NoDeDocumento[] {
  if (!arvore) return []
  const abrir = (nos: NoDaArvore[]): NoDeDocumento[] =>
    nos.flatMap((no) => (no.type === 'folder' ? abrir(no.items) : [no]))
  return [...abrir(arvore.mine), ...arvore.others.flatMap((o) => o.documents)]
}

/** Reduz e sobe a foto escolhida, pronta para entrar num item. Com erro, avisa a pessoa e devolve null. */
export async function subirFotoDoItem(arquivo: File): Promise<ImagemDoMapaMental | null> {
  try {
    const { imagem, width, height } = await prepararFoto(arquivo)
    const { publicUrl } = await subirImagem(imagem, 'mindmap')
    return { url: publicUrl, width, height }
  } catch (erro) {
    avisar(
      erro instanceof FotoRecusada
        ? erro.message
        : isApiError(erro)
          ? mensagemDoErro(erro)
          : 'Não foi possível enviar a imagem. Tente de novo.',
      'erro',
    )
    return null
  }
}
