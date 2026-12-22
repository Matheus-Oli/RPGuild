import { Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Avatar } from '@/components/comum/Avatar'
import type { Pessoa } from '@/lib/api/taberna'
import { useArrastarParaRolar } from '@/lib/useArrastarParaRolar'
import { cn } from '@/lib/utils'

interface QuemMaisVeProps {
  jogadores: Pessoa[]
  escolhidos: string[]
  aoAlternar: (userId: string) => void
}

/**
 * Os jogadores que também veem o documento privado, numa linha só. Quando não cabem, a linha rola
 * sem mostrar a barra: com a roda do mouse, arrastando, no toque ou pelo Tab. A borda esmaecida
 * avisa de que lado há mais gente.
 */
export function QuemMaisVe({ jogadores, escolhidos, aoAlternar }: QuemMaisVeProps) {
  const [linha, setLinha] = useState<HTMLDivElement | null>(null)
  const [mais, setMais] = useState({ antes: false, depois: false })
  useArrastarParaRolar(linha)

  useEffect(() => {
    if (!linha) return
    const medir = () => {
      const antes = linha.scrollLeft > 1
      const depois = linha.scrollLeft + linha.clientWidth < linha.scrollWidth - 1
      setMais((m) => (m.antes === antes && m.depois === depois ? m : { antes, depois }))
    }
    // No fim da linha, a roda volta a rolar a página.
    const roda = (e: WheelEvent) => {
      if (e.ctrlKey || e.shiftKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      const antes = linha.scrollLeft
      linha.scrollLeft += e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 32 : e.deltaY
      if (linha.scrollLeft !== antes) e.preventDefault()
    }
    const tamanho = new ResizeObserver(medir)
    tamanho.observe(linha)
    // Marcar alguém ou entrar um jogador muda a largura do conteúdo, não a da linha.
    for (const pessoa of linha.children) tamanho.observe(pessoa)
    linha.addEventListener('scroll', medir, { passive: true })
    linha.addEventListener('wheel', roda, { passive: false })
    return () => {
      tamanho.disconnect()
      linha.removeEventListener('scroll', medir)
      linha.removeEventListener('wheel', roda)
    }
  }, [linha, jogadores.length])

  return (
    <div role="group" aria-labelledby="d-quem-ve" className="dv-quem-ve">
      <span id="d-quem-ve">Quem mais vê</span>
      <div
        ref={setLinha}
        className={cn('dv-pessoas', mais.antes && 'mais-antes', mais.depois && 'mais-depois')}
      >
        {jogadores.map((p) => {
          const escolhido = escolhidos.includes(p.userId)
          return (
            <button
              key={p.userId}
              type="button"
              className="dv-pessoa"
              aria-pressed={escolhido}
              onClick={() => aoAlternar(p.userId)}
            >
              <Avatar nome={p.name} url={p.avatarUrl} className="size-7 text-xs text-tinta" />
              <span>{p.name}</span>
              {escolhido && (
                <Check aria-hidden="true" size={16} strokeWidth={2} className="flex-none" />
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
