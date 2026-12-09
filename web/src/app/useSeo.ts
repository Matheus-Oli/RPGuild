import { useEffect } from 'react'
import { useLocation } from 'react-router'
import { SITE_URL, seoDaRota, tituloCompleto } from './seo'

/** Contador de notificações que o sininho põe na frente do título, ex.: "(3) ". */
const CONTADOR = /^\(\d+\)\s*/

function meta(atributo: 'name' | 'property', chave: string, valor: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${atributo}="${chave}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(atributo, chave)
    document.head.appendChild(el)
  }
  el.content = valor
}

function canonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!el) {
    el = document.createElement('link')
    el.rel = 'canonical'
    document.head.appendChild(el)
  }
  el.href = href
}

/** Atualiza título, descrição, canonical e robots do <head> a cada troca de página. */
export function useSeo() {
  const { pathname } = useLocation()

  useEffect(() => {
    const seo = seoDaRota(pathname)
    const titulo = tituloCompleto(seo)
    const contador = document.title.match(CONTADOR)?.[0] ?? ''
    document.title = contador + titulo

    const url = SITE_URL + (pathname === '/' ? '/' : pathname.replace(/\/+$/, ''))
    meta('name', 'description', seo.descricao)
    meta('name', 'robots', seo.indexar ? 'index, follow' : 'noindex, follow')
    meta('property', 'og:title', titulo)
    meta('property', 'og:description', seo.descricao)
    meta('property', 'og:url', url)
    canonical(url)
  }, [pathname])
}
