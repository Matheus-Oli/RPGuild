import { X } from 'lucide-react'
import { Escolha } from '@/components/comum/Escolha'
import { escolherMicrofone, escolherSaida } from './chamada'
import { usePreferenciasDeVoz } from './estado'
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
