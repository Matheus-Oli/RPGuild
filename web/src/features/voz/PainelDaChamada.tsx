import { PhoneOff, X } from 'lucide-react'
import { useEffect, type CSSProperties, type RefObject } from 'react'
import { Link } from 'react-router'
import { Escolha } from '@/components/comum/Escolha'
import { Button } from '@/components/ui/button'
import { podeMudarVolume } from '@/features/musica/mesaDeAudio'
import type { Participante } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { escolherMicrofone, escolherSaida, mudarVolumeDe, sairDaChamada } from './chamada'
import { useChamada, usePreferenciasDeVoz } from './estado'
import { podeEscolherSaida, useAparelhos, type Aparelho } from './microfone'

/** Quem está na chamada, com o volume de cada um, e o microfone e a saída de som em uso. */
export function PainelDaChamada({
  barra,
  onFechar,
}: {
  barra: RefObject<HTMLDivElement | null>
  onFechar: () => void
}) {
  const { campanha, participantes, meuPeerId, semMicrofone, somBloqueado } = useChamada()
  const { microfone, saida } = usePreferenciasDeVoz()
  const { microfones, saidas } = useAparelhos()

  useEffect(() => {
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Element
      // A lista longa de aparelhos abre fora do painel.
      if (barra.current?.contains(alvo) || alvo.closest('.esc-painel')) return
      onFechar()
    }
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', tecla)
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', tecla)
    }
  }, [barra, onFechar])

  return (
    <div className="voz-painel" role="group" aria-label="Pessoas e som da chamada">
      <div className="mu-painel-cab gap-2">
        <Link to={`/campanhas/${campanha?.id}`} className="voz-campanha" title={campanha?.name}>
          {campanha?.name}
        </Link>
        <button type="button" className="mu-icone" aria-label="Fechar" onClick={onFechar}>
          <X aria-hidden="true" size={16} strokeWidth={1.8} />
        </button>
      </div>
      {somBloqueado && (
        <small className="text-terracota">
          O navegador segurou o som: clique em qualquer lugar da página para ouvir.
        </small>
      )}
      <ul className="voz-lista">
        {participantes.map((p) => (
          <Pessoa key={p.peerId} pessoa={p} euMesmo={p.peerId === meuPeerId} />
        ))}
      </ul>
      <Aparelhos
        titulo="Microfone"
        aparelhos={microfones}
        escolhido={microfone}
        aoMudar={escolherMicrofone}
      />
      {semMicrofone && (
        <small className="text-terracota">
          Você está só ouvindo. Libere o microfone no navegador e toque no botão dele.
        </small>
      )}
      {podeEscolherSaida() && (
        <Aparelhos
          titulo="Saída de som"
          aparelhos={saidas}
          escolhido={saida}
          aoMudar={escolherSaida}
        />
      )}
      <Button type="button" size="linha" className="so-no-celular" onClick={sairDaChamada}>
        <PhoneOff aria-hidden="true" size={15} strokeWidth={1.8} /> SAIR DA CHAMADA
      </Button>
    </div>
  )
}

function Pessoa({ pessoa, euMesmo }: { pessoa: Participante; euMesmo: boolean }) {
  const ligacao = useChamada((s) => s.ligacoes[pessoa.peerId])
  const volume = usePreferenciasDeVoz((s) => s.volumes[pessoa.userId] ?? 1)
  const porCento = Math.round(volume * 100)
  const estado = euMesmo
    ? 'Você'
    : ligacao === 'sem-conexao'
      ? 'Sem conexão. Tentando de novo…'
      : ligacao === 'ligando'
        ? 'Ligando…'
        : pessoa.muted
          ? 'Microfone desligado'
          : ''
  return (
    <li className="voz-pessoa">
      <AvatarNaChamada pessoa={pessoa} />
      <div className="min-w-0 flex-auto">
        <b className="mu-corta" title={pessoa.name}>
          {pessoa.name}
        </b>
        {estado && <small className="block text-muted-foreground">{estado}</small>}
        {!euMesmo && podeMudarVolume() && (
          <input
            type="range"
            className="mu-fina"
            min={0}
            max={100}
            step={1}
            value={porCento}
            aria-label={`Volume de ${pessoa.name} (só para você)`}
            aria-valuetext={`${porCento}%`}
            style={{ '--parte': `${porCento}%` } as CSSProperties}
            onChange={(e) => mudarVolumeDe(pessoa.userId, Number(e.target.value) / 100)}
          />
        )}
      </div>
    </li>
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
  // Com um aparelho só, não há o que escolher.
  if (aparelhos.length < 2) return null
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
