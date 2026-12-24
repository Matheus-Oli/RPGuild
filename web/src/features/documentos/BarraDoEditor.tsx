import { useEditorState, type Editor } from '@tiptap/react'
import { ImageIcon, Link as IconeDeLink, List, LoaderCircle, Quote, Table } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Dica } from './Dica'
import { atalho } from './regras'

interface BotaoProps {
  rotulo: string
  atalho?: string
  ativo?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

function Botao({ rotulo, atalho, ativo, disabled, onClick, children }: BotaoProps) {
  return (
    <Dica texto={rotulo} atalho={atalho}>
      <button
        type="button"
        aria-label={rotulo}
        aria-pressed={ativo}
        disabled={disabled}
        // Sem tirar o foco do texto: a seleção continua onde estava.
        onMouseDown={(e) => e.preventDefault()}
        onClick={onClick}
        className={cn('dv-ferramenta', ativo && 'ativa')}
      >
        {children}
      </button>
    </Dica>
  )
}

const Espaco = () => <span aria-hidden="true" className="w-2 flex-none" />

interface BarraDoEditorProps {
  editor: Editor
  onLink: () => void
  onImagem: () => void
  enviandoImagem: boolean
}

/** A barra de formatação do protótipo, com o atalho de cada botão na dica. */
export function BarraDoEditor({ editor, onLink, onImagem, enviandoImagem }: BarraDoEditorProps) {
  const ativo = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      negrito: e.isActive('bold'),
      italico: e.isActive('italic'),
      sublinhado: e.isActive('underline'),
      riscado: e.isActive('strike'),
      titulo1: e.isActive('heading', { level: 1 }),
      titulo2: e.isActive('heading', { level: 2 }),
      titulo3: e.isActive('heading', { level: 3 }),
      lista: e.isActive('bulletList'),
      citacao: e.isActive('blockquote'),
      link: e.isActive('link'),
      tabela: e.isActive('table'),
    }),
  })

  const cadeia = () => editor.chain().focus()

  return (
    <div role="toolbar" aria-label="Formatação" className="dv-barra">
      <Botao
        rotulo="Negrito"
        atalho={atalho('B')}
        ativo={ativo.negrito}
        onClick={() => cadeia().toggleBold().run()}
      >
        <b>B</b>
      </Botao>
      <Botao
        rotulo="Itálico"
        atalho={atalho('I')}
        ativo={ativo.italico}
        onClick={() => cadeia().toggleItalic().run()}
      >
        <i>I</i>
      </Botao>
      <Botao
        rotulo="Sublinhado"
        atalho={atalho('U')}
        ativo={ativo.sublinhado}
        onClick={() => cadeia().toggleUnderline().run()}
      >
        <u>U</u>
      </Botao>
      <Botao
        rotulo="Riscado"
        atalho={atalho('Shift S')}
        ativo={ativo.riscado}
        onClick={() => cadeia().toggleStrike().run()}
      >
        <s>S</s>
      </Botao>
      <Espaco />
      <Botao
        rotulo="Título 1"
        ativo={ativo.titulo1}
        onClick={() => cadeia().toggleHeading({ level: 1 }).run()}
      >
        H1
      </Botao>
      <Botao
        rotulo="Título 2"
        ativo={ativo.titulo2}
        onClick={() => cadeia().toggleHeading({ level: 2 }).run()}
      >
        H2
      </Botao>
      <Botao
        rotulo="Título 3"
        ativo={ativo.titulo3}
        onClick={() => cadeia().toggleHeading({ level: 3 }).run()}
      >
        H3
      </Botao>
      <Espaco />
      <Botao rotulo="Lista" ativo={ativo.lista} onClick={() => cadeia().toggleBulletList().run()}>
        <List aria-hidden="true" size={16} strokeWidth={1.6} />
      </Botao>
      <Botao
        rotulo="Citação"
        ativo={ativo.citacao}
        onClick={() => cadeia().toggleBlockquote().run()}
      >
        <Quote aria-hidden="true" size={16} strokeWidth={1.6} />
      </Botao>
      <Botao
        rotulo="Tabela"
        ativo={ativo.tabela}
        disabled={ativo.tabela}
        onClick={() => cadeia().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
      >
        <Table aria-hidden="true" size={16} strokeWidth={1.6} />
      </Botao>
      <Botao rotulo="Link" atalho={atalho('K')} ativo={ativo.link} onClick={onLink}>
        <IconeDeLink aria-hidden="true" size={16} strokeWidth={1.6} />
      </Botao>
      <Botao rotulo="Imagem" disabled={enviandoImagem} onClick={onImagem}>
        {enviandoImagem ? (
          <LoaderCircle aria-hidden="true" size={16} strokeWidth={1.6} className="animate-spin" />
        ) : (
          <ImageIcon aria-hidden="true" size={16} strokeWidth={1.6} />
        )}
      </Botao>
      {ativo.tabela && (
        <div role="group" aria-label="Tabela" className="dv-da-tabela">
          <Botao rotulo="Nova linha abaixo" onClick={() => cadeia().addRowAfter().run()}>
            + Linha
          </Botao>
          <Botao rotulo="Nova coluna à direita" onClick={() => cadeia().addColumnAfter().run()}>
            + Coluna
          </Botao>
          <Botao rotulo="Excluir esta linha" onClick={() => cadeia().deleteRow().run()}>
            − Linha
          </Botao>
          <Botao rotulo="Excluir esta coluna" onClick={() => cadeia().deleteColumn().run()}>
            − Coluna
          </Botao>
          <Botao rotulo="Excluir a tabela" onClick={() => cadeia().deleteTable().run()}>
            Excluir tabela
          </Botao>
        </div>
      )}
    </div>
  )
}
