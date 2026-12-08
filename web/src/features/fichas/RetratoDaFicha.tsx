import { ImagePlus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import { RETRATO, type ImagemNoForm } from '@/features/campanhas/imagens'
import { useSeletorDeImagem } from '@/features/campanhas/useSeletorDeImagem'
import type { Ficha, RemendoDaFicha } from '@/lib/api/fichas'
import { enviarImagem } from '@/lib/api/uploads'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { MenuSuspenso } from './MenuSuspenso'

interface RetratoDaFichaProps {
  ficha: Ficha
  /** Grava o retrato pelo salvamento da ficha (`PATCH {portraitPath}`). */
  mudar: (remendo: RemendoDaFicha) => void
  className?: string
}

/**
 * O retrato do cabeçalho (ou as iniciais). Para o dono, clicar abre "Trocar retrato" e "Remover
 * retrato": a imagem é recortada em quadrado, sobe como `portrait` e vai no `PATCH`.
 */
export function RetratoDaFicha({ ficha, mudar, className }: RetratoDaFichaProps) {
  const [menu, setMenu] = useState(false)
  const [enviando, setEnviando] = useState(false)

  const aoEscolher = async (estado: ImagemNoForm) => {
    if (estado.tipo !== 'nova') return
    setEnviando(true)
    try {
      mudar({ portraitPath: await enviarImagem(estado.imagem, 'portrait') })
    } catch {
      avisar('Não foi possível enviar a imagem. Tente de novo.', 'erro')
    } finally {
      URL.revokeObjectURL(estado.url)
      setEnviando(false)
    }
  }
  const seletor = useSeletorDeImagem(RETRATO, (estado) => void aoEscolher(estado))

  useEffect(() => {
    if (seletor.erro) avisar(seletor.erro, 'erro')
  }, [seletor.erro])

  const avatar = (
    <Avatar
      nome={ficha.name}
      url={ficha.portraitUrl}
      className={cn(className, enviando && 'fx-enviando')}
    />
  )
  if (!ficha.canEdit) return avatar

  return (
    <span className="fx-ancora">
      {seletor.elemento}
      <button
        type="button"
        className="fx-retrato-bt"
        aria-label="Retrato do personagem"
        aria-haspopup="menu"
        aria-expanded={menu}
        disabled={enviando}
        onClick={() => setMenu((m) => !m)}
      >
        {avatar}
      </button>
      <MenuSuspenso aberto={menu} onFechar={() => setMenu(false)} rotulo="Retrato">
        <button type="button" role="menuitem" onClick={seletor.abrir}>
          <ImagePlus aria-hidden="true" size={16} strokeWidth={1.8} /> Trocar retrato
        </button>
        {ficha.portraitUrl && (
          <button
            type="button"
            role="menuitem"
            className="perigo"
            onClick={() => mudar({ portraitPath: null })}
          >
            <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> Remover retrato
          </button>
        )}
      </MenuSuspenso>
    </span>
  )
}
