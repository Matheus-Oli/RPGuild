import type { No } from './texto'

export type Formato = 'pdf' | 'word' | 'markdown'

export const FORMATOS: { id: Formato; nome: string; extensao: string }[] = [
  { id: 'pdf', nome: 'PDF', extensao: 'pdf' },
  { id: 'word', nome: 'Word', extensao: 'docx' },
  { id: 'markdown', nome: 'Markdown', extensao: 'md' },
]

/** O nome do arquivo: o título, sem o que o Windows não aceita. */
export function nomeDoArquivo(titulo: string, extensao: string): string {
  const limpo = titulo
    // eslint-disable-next-line no-control-regex
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100)
    .replace(/[. ]+$/, '')
  return `${limpo || 'Sem título'}.${extensao}`
}

function salvar(arquivo: Blob, nome: string) {
  const url = URL.createObjectURL(arquivo)
  const link = document.createElement('a')
  link.href = url
  link.download = nome
  document.body.append(link)
  link.click()
  link.remove()
  // O Safari ainda está lendo o endereço logo depois do clique.
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}

async function gerar(formato: Formato, titulo: string, conteudo: No) {
  if (formato === 'markdown') {
    const { paraMarkdown } = await import('./paraMarkdown')
    const texto = paraMarkdown(titulo, conteudo)
    return { arquivo: new Blob([texto], { type: 'text/markdown;charset=utf-8' }), falharam: 0 }
  }
  const { carregarImagens } = await import('./imagens')
  const { imagens, falharam } = await carregarImagens(conteudo)
  const arquivo =
    formato === 'pdf'
      ? await (await import('./paraPdf')).paraPdf(titulo, conteudo, imagens)
      : await (await import('./paraWord')).paraWord(titulo, conteudo, imagens)
  return { arquivo, falharam }
}

/** Um PDF com desenho próprio (a ficha), no lugar do PDF de texto corrido. */
export type GerarPdf = () => Promise<{ arquivo: Blob; falharam: number }>

/**
 * Gera o arquivo no navegador e baixa. Devolve quantas imagens não entraram. As bibliotecas de cada
 * formato só são carregadas na hora de usar.
 */
export async function baixarConteudo(
  formato: Formato,
  titulo: string,
  conteudo: No,
  gerarPdf?: GerarPdf,
): Promise<number> {
  const nome = titulo.trim() || 'Sem título'
  const { arquivo, falharam } = await (formato === 'pdf' && gerarPdf
    ? gerarPdf()
    : gerar(formato, nome, conteudo))
  salvar(arquivo, nomeDoArquivo(nome, FORMATOS.find((f) => f.id === formato)!.extensao))
  return falharam
}
