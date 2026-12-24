import { X } from 'lucide-react'
import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { atalhoDe } from './atalho'
import { escolherMicrofone, escolherSaida } from './chamada'
import { mudarPreferencias, usePreferenciasDeVoz } from './estado'
import { podeEscolherSaida, useAparelhos, type Aparelho } from './microfone'

/** O microfone e a saída de som em uso na chamada. */
export function AjustesDeSom({ onFechar }: { onFechar: () => void }) {
  const { microfone, saida } = usePreferenciasDeVoz()
  const { microfones, saidas } = useAparelhos()
  return (
    <div className="voz-ajustes" role="group" aria-label="Microfone e saída de som">
      <button
        type="button"
        className="mu-icone voz-ajustes-fechar"
        aria-label="Fechar"
        onClick={onFechar}
      >
        <X aria-hidden="true" size={16} strokeWidth={1.8} />
      </button>
      <Aparelhos
        titulo="Microfone"
        aparelhos={microfones}
        escolhido={microfone}
        aoMudar={escolherMicrofone}
      />
      {podeEscolherSaida() ? (
        <Aparelhos
          titulo="Saída de som"
          aparelhos={saidas}
          escolhido={saida}
          aoMudar={escolherSaida}
        />
      ) : (
        <small className="text-muted-foreground">
          Neste navegador, a saída de som é a escolhida no aparelho.
        </small>
      )}
      <AtalhoDoMicrofone />
    </div>
  )
}

/** Clicar e apertar as teclas troca o atalho; Esc ou clicar fora desiste. */
function AtalhoDoMicrofone() {
  const atalho = usePreferenciasDeVoz((s) => s.atalhoDoMicrofone)
  const [gravando, setGravando] = useState(false)
  return (
    <div className="voz-atalho">
      <span className="mu-painel-titulo">Atalho para se mutar</span>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="voz-atalho-tecla"
          data-gravando={gravando || undefined}
          title="Clique e aperte as teclas"
          onClick={(e) => {
            e.currentTarget.focus()
            setGravando(true)
          }}
          onBlur={() => setGravando(false)}
          onKeyDown={(e) => {
            if (!gravando || e.key === 'Tab') return
            e.preventDefault()
            e.stopPropagation()
            const novo = atalhoDe(e.nativeEvent)
            if (novo) mudarPreferencias({ atalhoDoMicrofone: novo })
            if (novo || e.key === 'Escape') setGravando(false)
          }}
        >
          {gravando ? 'Aperte as teclas…' : (atalho?.rotulo ?? 'Escolher')}
        </button>
        {atalho && !gravando && (
          <button
            type="button"
            className="mu-icone"
            aria-label="Tirar o atalho"
            title="Tirar o atalho"
            onClick={() => mudarPreferencias({ atalhoDoMicrofone: null })}
          >
            <X aria-hidden="true" size={16} strokeWidth={1.8} />
          </button>
        )}
      </div>
      <small className="text-muted-foreground">
        Funciona com o site ou a janelinha da chamada em uso, não dentro de outro programa.
      </small>
    </div>
  )
}

function Aparelhos({
  titulo,
  aparelhos,
  escolhido,
  aoMudar,
}: {
  titulo: string
  aparelhos: Aparelho[]
  escolhido: string
  aoMudar: (id: string) => void
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="mu-painel-titulo">{titulo}</span>
      <Escolha
        compacta
        className="voz-aparelhos"
        rotulo={titulo}
        vazia="Padrão do aparelho"
        opcoes={aparelhos.map((a) => ({ valor: a.id, rotulo: a.nome }))}
        valor={aparelhos.some((a) => a.id === escolhido) ? escolhido : ''}
        aoMudar={aoMudar}
      />
    </div>
  )
}
