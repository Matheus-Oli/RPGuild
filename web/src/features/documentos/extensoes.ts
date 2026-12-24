import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import StarterKit from '@tiptap/starter-kit'
import { linkPermitido } from './regras'

/** A formatação que o documento aceita. O editor e a importação de arquivos usam a mesma. */
export const extensoesDoTexto = (editavel: boolean) => [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: {
      openOnClick: !editavel,
      autolink: true,
      defaultProtocol: 'https',
      // Só http e https; o que vier sem protocolo ganha o https.
      isAllowedUri: (url, ctx) =>
        ctx.defaultValidate(url) && (linkPermitido(url) || !/^[a-z][a-z\d+.-]*:/i.test(url)),
      HTMLAttributes: { target: '_blank', rel: 'noopener noreferrer' },
    },
  }),
  TableKit.configure({ table: { renderWrapper: true } }),
]

/** Todas as extensões, sem o que é só da tela: para ler HTML fora do editor. */
export const extensoesParaLer = () => [
  ...extensoesDoTexto(false),
  // As imagens do Word vêm dentro do endereço (`data:`); a importação sobe cada uma e troca.
  Image.configure({ allowBase64: true }),
]
