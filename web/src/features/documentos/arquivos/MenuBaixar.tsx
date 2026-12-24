import { Download, LoaderCircle } from 'lucide-react'
import { useState } from 'react'
import { MenuSuspenso } from '@/features/fichas/MenuSuspenso'
import { avisar } from '@/lib/avisos'
import { baixarConteudo, FORMATOS, type Formato, type GerarPdf } from './baixar'
import type { No } from './texto'

interface MenuBaixarProps {
  /** O título e o conteúdo de agora, lidos na hora do clique. */
  ler: () => { titulo: string; conteudo: No } | null
  gerarPdf?: GerarPdf
  /** O `data-tour` do botão, quando um passo do tour o destaca. */
  tour?: string
}

/** O botão "Baixar", com os três formatos. */
export function MenuBaixar({ ler, gerarPdf, tour }: MenuBaixarProps) {
  const [aberto, setAberto] = useState(false)
  const [gerando, setGerando] = useState(false)

  const baixar = async (formato: Formato) => {
    const oque = ler()
    if (!oque || gerando) return
    setGerando(true)
    try {
      const falharam = await baixarConteudo(formato, oque.titulo, oque.conteudo, gerarPdf)
      if (falharam > 0)
        avisar(
          falharam === 1
            ? 'Uma imagem não pôde ser carregada e ficou fora do arquivo.'
            : `${falharam} imagens não puderam ser carregadas e ficaram fora do arquivo.`,
          'erro',
        )
    } catch (erro) {
      console.error(erro)
      avisar('Não foi possível gerar o arquivo. Tente de novo.', 'erro')
    } finally {
      setGerando(false)
    }
  }

  return (
    <span className="mb-ancora">
      <button
        type="button"
        className="mb-botao"
        data-tour={tour}
        aria-haspopup="menu"
        aria-expanded={aberto}
        disabled={gerando}
        onClick={() => setAberto((a) => !a)}
      >
        {gerando ? (
          <LoaderCircle aria-hidden="true" size={16} strokeWidth={1.8} className="animate-spin" />
        ) : (
          <Download aria-hidden="true" size={16} strokeWidth={1.8} />
        )}
        {gerando ? 'Preparando…' : 'Baixar'}
      </button>
      <MenuSuspenso aberto={aberto} onFechar={() => setAberto(false)} aDireita rotulo="Baixar como">
        {FORMATOS.map((f) => (
          <button key={f.id} type="button" role="menuitem" onClick={() => void baixar(f.id)}>
            {f.nome}
            <span className="mb-extensao">.{f.extensao}</span>
          </button>
        ))}
      </MenuSuspenso>
    </span>
  )
}
