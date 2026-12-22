import type { NoDaArvore } from '@/lib/api/documentos'
import { LIMITE_DA_IMAGEM } from '@/lib/api/uploads'
import { TIPOS_DE_IMAGEM } from '@/lib/recortarImagem'

const listar = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** Quem vê o documento privado, para o dono. `nomes`: os jogadores que ele escolheu. */
export function textoDoPrivado(donoEhMestre: boolean, nomes: string[]): string {
  const base = donoEhMestre ? ['você'] : ['você', 'o mestre']
  if (nomes.length === 0)
    return `Privado: só ${listar.format(base)} ${donoEhMestre ? 'vê' : 'veem'}.`
  const novos = 'Quem você adiciona recebe um aviso no sininho.'
  return `Privado: ${listar.format([...base, ...nomes])} veem. ${novos}`
}

/** Na leitura: por que quem não é o dono vê este documento privado. */
export function textoDoPrivadoNaLeitura(souMestre: boolean, nomes: string[]): string {
  if (!souMestre) return 'Privado: compartilhado com você.'
  return nomes.length === 0
    ? 'Privado: só o autor e você veem.'
    : `Privado: ${listar.format(['o autor', 'você', ...nomes])} veem.`
}

/** As duas listas têm as mesmas pessoas, em qualquer ordem. */
export const mesmasPessoas = (a: string[], b: string[]) =>
  a.length === b.length && a.every((id) => b.includes(id))

export const TEXTO_DO_PUBLICO =
  'Público: todos da campanha podem ler. Eles recebem um aviso no sininho.'

/** Volta para a seção Documentos da página da campanha. */
export const linkDosDocumentos = (campanhaId: string) => `/campanhas/${campanhaId}#sec-documentos`

export interface OpcaoDePasta {
  id: string
  nome: string
  /** 0 = pasta da raiz; 1 = subpasta (recuada no seletor). */
  nivel: number
}

/** As pastas da árvore do dono, na ordem manual, com as subpastas logo abaixo da mãe. */
export function pastasDaArvore(nos: NoDaArvore[], nivel = 0): OpcaoDePasta[] {
  return nos.flatMap((no) =>
    no.type === 'folder'
      ? [{ id: no.id, nome: no.name, nivel }, ...pastasDaArvore(no.items, nivel + 1)]
      : [],
  )
}

/** O link só aceita http e https (o mesmo vale para o que o TipTap reconhece sozinho). */
export function urlValida(texto: string): string | null {
  const limpo = texto.trim()
  if (!limpo) return null
  const comProtocolo = /^[a-z][a-z\d+.-]*:/i.test(limpo) ? limpo : `https://${limpo}`
  try {
    const url = new URL(comProtocolo)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
    if (!url.hostname.includes('.') && url.hostname !== 'localhost') return null
    return url.href
  } catch {
    return null
  }
}

export const linkPermitido = (url: string) => /^https?:\/\//i.test(url)

/** O motivo de a imagem não poder subir, ou null se ela serve (mesmos tipos e limite do site). */
export function problemaDaImagem(arquivo: File): string | null {
  if (!TIPOS_DE_IMAGEM.includes(arquivo.type)) return 'Use uma imagem PNG, JPEG, WebP ou GIF.'
  if (arquivo.size > LIMITE_DA_IMAGEM) return 'A imagem passa de 5 MB. Escolha uma menor.'
  return null
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/** "Salvo às 21:52" (hoje) ou "Salvo em 28/11 às 21:52". */
export function textoDoSalvo(iso: string, agora: Date = new Date()): string {
  const data = new Date(iso)
  const hora = `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}`
  if (data.toDateString() === agora.toDateString()) return `Salvo às ${hora}`
  return `Salvo em ${doisDigitos(data.getDate())}/${doisDigitos(data.getMonth() + 1)} às ${hora}`
}

/** Mac usa Cmd no lugar do Ctrl (nas dicas e no Cmd+S). */
export const ehMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.platform || '')

export const atalho = (tecla: string) => `${ehMac ? '⌘' : 'Ctrl'} ${tecla}`
