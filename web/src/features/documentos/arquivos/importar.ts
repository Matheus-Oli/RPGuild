import { generateJSON, type JSONContent } from '@tiptap/react'
import { TITULO_DO_DOCUMENTO_MAXIMO } from '@/features/campanhas/pagina/regrasDeDocumentos'
import {
  criarDocumento,
  excluirDocumento,
  salvarDocumento,
  type ConteudoDoDocumento,
} from '@/lib/api/documentos'
import { subirImagem } from '@/lib/api/uploads'
import { prepararFoto } from '@/lib/prepararFoto'
import { extensoesParaLer } from '../extensoes'
import { textoPuro, type No } from './texto'

const ARQUIVO_MAXIMO = 20 * 1024 * 1024
/** O limite da API para o conteúdo de um documento. */
const CONTEUDO_MAXIMO = 1024 * 1024
/** O espaço das imagens é pequeno e de todo mundo: um arquivo só não pode enchê-lo. */
const IMAGENS_MAXIMO = 30

/** O arquivo não serve: a mensagem vai direto para a pessoa. */
export class ArquivoRecusado extends Error {
  override name = 'ArquivoRecusado'
}

interface ArquivoLido {
  titulo: string
  conteudo: ConteudoDoDocumento
  /** Imagens que ficaram de fora. */
  imagensPerdidas: number
}

async function htmlDoWord(arquivo: File): Promise<string> {
  const { default: mammoth } = await import('mammoth')
  try {
    const { value } = await mammoth.convertToHtml(
      { arrayBuffer: await arquivo.arrayBuffer() },
      { styleMap: ['u => u'] },
    )
    return value
  } catch {
    throw new ArquivoRecusado('Não foi possível ler esse Word. Abra e salve de novo como .docx.')
  }
}

async function htmlDoMarkdown(arquivo: File): Promise<string> {
  const [{ unified }, parse, gfm, rehype, stringify] = await Promise.all([
    import('unified'),
    import('remark-parse'),
    import('remark-gfm'),
    import('remark-rehype'),
    import('rehype-stringify'),
  ])
  // O cabeçalho de propriedades (Obsidian e outros) não é texto do documento.
  const texto = (await arquivo.text())
    .replace(/^\uFEFF/, '')
    .replace(/^---\r?\n[\s\S]*?\r?\n---(\r?\n|$)/, '')
  // O HTML escrito no Markdown passa (`<u>`, `<br>`): quem filtra é a lista do que o editor aceita.
  return String(
    await unified()
      .use(parse.default)
      .use(gfm.default)
      .use(rehype.default, { allowDangerousHtml: true })
      .use(stringify.default, { allowDangerousHtml: true })
      .process(texto),
  )
}

/** Ajusta o que o editor não tem para o mais parecido que ele tem. */
function adaptar(html: string): string {
  // O documento do DOMParser é inerte: não roda script nem busca imagem.
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script, style, template').forEach((e) => e.remove())
  doc.querySelectorAll('h4, h5, h6').forEach((e) => {
    const h3 = doc.createElement('h3')
    h3.append(...e.childNodes)
    e.replaceWith(h3)
  })
  doc.querySelectorAll('pre').forEach((e) => {
    const p = doc.createElement('p')
    const linhas = (e.textContent ?? '').replace(/\n$/, '').split('\n')
    linhas.forEach((l, i) => p.append(...(i ? [doc.createElement('br'), l] : [l])))
    e.replaceWith(p)
  })
  doc.querySelectorAll('input[type="checkbox"]').forEach((e) => {
    e.replaceWith(e.hasAttribute('checked') ? '☑' : '☐')
  })
  return doc.body.innerHTML
}

async function comoArquivo(src: string): Promise<File> {
  if (!/^(data:image\/|https:\/\/)/i.test(src)) throw new Error('Imagem fora do arquivo.')
  const resposta = await fetch(src)
  if (!resposta.ok) throw new Error('Imagem indisponível.')
  const blob = await resposta.blob()
  return new File([blob], 'imagem', { type: blob.type })
}

/**
 * Sobe as imagens para o espaço de quem importa e troca os endereços: a API só aceita imagem que a
 * própria pessoa enviou. A que não der (formato do Word que o navegador não abre, site que não
 * deixa copiar) sai do documento e é contada.
 */
async function subirImagens(raiz: No): Promise<number> {
  const enviadas = new Map<string, Promise<string>>()
  let perdidas = 0
  const enviar = async (src: string) => {
    const { imagem } = await prepararFoto(await comoArquivo(src))
    return (await subirImagem(imagem, 'document')).publicUrl
  }
  const percorrer = async (no: No) => {
    if (!no.content) return
    const filhos: JSONContent[] = []
    for (const filho of no.content) {
      if (filho.type !== 'image') {
        await percorrer(filho)
        filhos.push(filho)
        continue
      }
      const src = String(filho.attrs?.src ?? '')
      try {
        if (!enviadas.has(src)) {
          if (enviadas.size >= IMAGENS_MAXIMO) throw new Error('Imagens demais.')
          enviadas.set(src, enviar(src))
        }
        filhos.push({ ...filho, attrs: { ...filho.attrs, src: await enviadas.get(src) } })
      } catch {
        perdidas++
      }
    }
    // Célula, item de lista e citação precisam de pelo menos um parágrafo.
    if (!filhos.length && no.type !== 'doc' && no.type !== 'paragraph' && no.type !== 'heading')
      filhos.push({ type: 'paragraph' })
    no.content = filhos
  }
  await percorrer(raiz)
  return perdidas
}

const semExtensao = (nome: string) => nome.replace(/\.[^.]+$/, '').trim()

/** O maior título do começo vira o título do documento; sem ele, vale o nome do arquivo. */
function separarTitulo(conteudo: No, arquivo: string): string {
  const maximo = TITULO_DO_DOCUMENTO_MAXIMO
  const [primeiro] = conteudo.content ?? []
  const texto = primeiro ? textoPuro(primeiro).replace(/\s+/g, ' ').trim() : ''
  if (
    primeiro?.type === 'heading' &&
    primeiro.attrs?.level === 1 &&
    texto.length <= maximo &&
    texto
  ) {
    conteudo.content = conteudo.content!.slice(1)
    return texto
  }
  return (semExtensao(arquivo) || 'Documento importado').slice(0, maximo)
}

const tamanho = (conteudo: No) => new TextEncoder().encode(JSON.stringify(conteudo)).length

/** Lê um .docx ou .md, sobe as imagens e devolve o conteúdo pronto para salvar. */
async function lerArquivo(arquivo: File): Promise<ArquivoLido> {
  const extensao = /\.([^.]+)$/.exec(arquivo.name)?.[1]?.toLowerCase() ?? ''
  if (extensao === 'doc')
    throw new ArquivoRecusado('Esse é o formato antigo do Word. Salve como .docx e tente de novo.')
  if (!['docx', 'md', 'markdown'].includes(extensao))
    throw new ArquivoRecusado('Escolha um arquivo do Word (.docx) ou Markdown (.md).')
  if (arquivo.size > ARQUIVO_MAXIMO)
    throw new ArquivoRecusado('O arquivo passa de 20 MB. Divida em partes menores.')

  const html = extensao === 'docx' ? await htmlDoWord(arquivo) : await htmlDoMarkdown(arquivo)
  const conteudo = generateJSON(adaptar(html), extensoesParaLer()) as ConteudoDoDocumento
  const titulo = separarTitulo(conteudo, arquivo.name)

  // Confere o texto antes de subir as imagens: as do Word vêm dentro do endereço e não contam.
  const soTexto = JSON.stringify(conteudo).replace(/"data:image\/[^"]*"/g, '""')
  if (new TextEncoder().encode(soTexto).length > CONTEUDO_MAXIMO)
    throw new ArquivoRecusado('O texto é grande demais para um documento só. Divida em partes.')
  const imagensPerdidas = await subirImagens(conteudo)
  if (tamanho(conteudo) > CONTEUDO_MAXIMO)
    throw new ArquivoRecusado('O texto é grande demais para um documento só. Divida em partes.')
  return { titulo, conteudo, imagensPerdidas }
}

/** Cria um documento privado de quem importa, na pasta escolhida. O arquivo original não é guardado. */
export async function importarDocumento(campanhaId: string, pastaId: string | null, arquivo: File) {
  const { titulo, conteudo, imagensPerdidas } = await lerArquivo(arquivo)
  const { id } = await criarDocumento(campanhaId, titulo, pastaId)
  try {
    await salvarDocumento(id, {
      title: titulo,
      content: conteudo,
      visibility: 'private',
      folderId: pastaId,
      viewerIds: [],
    })
  } catch (erro) {
    // Sem o conteúdo, o documento vazio só confundiria.
    await excluirDocumento(id).catch(() => {})
    throw erro
  }
  return { id, titulo, imagensPerdidas }
}
