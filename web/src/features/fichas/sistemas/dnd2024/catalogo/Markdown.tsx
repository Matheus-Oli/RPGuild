import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

/**
 * A descrição do catálogo em markdown (negrito, itálico, listas e tabelas). Sem HTML: o
 * react-markdown ignora o HTML do texto por padrão. Carregado sob demanda (`DescricaoDoCatalogo`).
 */
export default function Markdown({ texto }: { texto: string }) {
  return <ReactMarkdown remarkPlugins={[remarkGfm]}>{texto}</ReactMarkdown>
}
