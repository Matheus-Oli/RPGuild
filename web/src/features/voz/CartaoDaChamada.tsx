import { HeadphoneOff, Headphones, Maximize2, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { MAXIMO_NA_CHAMADA, useQuemEstaNaChamada, type Participante } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { entrarNaChamada, sairDaChamada } from './chamada'
import { BotaoDeSair, BotaoDoFone, BotaoDoMicrofone } from './Controles'
import { useCoresDaChamada } from './cores'
import { expandirChamada, useCartaoNaTela, useChamada } from './estado'
import { VolumeDaPessoa } from './VolumeDaPessoa'

const juntar = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/**
 * O chat de voz: quem está nele e o botão para entrar ou os controles. É uma coluna à esquerda da conversa no PC
 * (no Chat da campanha e em Mensagens) e uma faixa em cima dela no celular.
 */
export function CartaoDaChamada({ campanha }: { campanha: { id: string; name: string } }) {
  const naApi = useQuemEstaNaChamada(campanha.id)
  const status = useChamada((s) => (s.campanha?.id === campanha.id ? s.status : 'fora'))
  const naChamada = useChamada((s) => s.participantes)
  const meuPeerId = useChamada((s) => s.meuPeerId)
  const pessoas = status === 'dentro' ? naChamada : naApi
  const cores = useCoresDaChamada(campanha.id, pessoas)
  const nomes = juntar.format(pessoas.map((p) => p.name))
  const cheia = status === 'fora' && pessoas.length >= MAXIMO_NA_CHAMADA
  const dentro = status === 'dentro'

  // Com a chamada à vista aqui, a miniatura só taparia a conversa.
  useEffect(() => {
    if (!dentro) return
    useCartaoNaTela.setState(true, true)
    return () => useCartaoNaTela.setState(false, true)
  }, [dentro])

  return (
    <section className="voz-cartao" aria-label="Chat de voz" data-tour="chamada-de-voz">
      <header className="voz-cartao-cab">
        <span className={cn('voz-cartao-simbolo', pessoas.length > 0 && 'ligado')}>
          <Volume2 aria-hidden="true" size={20} strokeWidth={1.8} />
        </span>
        <div className="min-w-0">
          <h2>Chat de voz</h2>
          <p>{pessoas.length > 0 ? `${pessoas.length} de ${MAXIMO_NA_CHAMADA}` : 'Vazio agora'}</p>
        </div>
      </header>
      {pessoas.length === 0 ? (
        <div className="voz-cartao-vazio">
          <span className="voz-cartao-fone">
            <Headphones aria-hidden="true" size={34} strokeWidth={1.5} />
          </span>
          <strong>Ninguém na chamada</strong>
          <p>Entre para conversar com a mesa. O grupo recebe um aviso.</p>
        </div>
      ) : (
        <>
          <ul className="voz-cartao-lista">
            {pessoas.map((p) => (
              <Pessoa
                key={p.peerId}
                pessoa={p}
                cor={cores[p.userId]}
                comVolume={dentro && p.peerId !== meuPeerId}
              />
            ))}
          </ul>
          <span className="voz-cartao-texto voz-cartao-nomes" title={nomes} aria-hidden="true">
            {nomes}
          </span>
        </>
      )}
      {status === 'fora' && (
        <Button
          type="button"
          size="linha"
          className="voz-entrar"
          disabled={cheia}
          aria-label={cheia ? undefined : 'Entrar na chamada'}
          onClick={() => entrarNaChamada(campanha)}
        >
          <Phone aria-hidden="true" size={15} strokeWidth={1.8} />
          {cheia ? 'CHEIA' : 'ENTRAR'}
        </Button>
      )}
      {status === 'entrando' && (
        <Button type="button" size="linha" variant="perigo" onClick={sairDaChamada}>
          <PhoneOff aria-hidden="true" size={15} strokeWidth={1.8} /> CANCELAR
        </Button>
      )}
      {dentro && (
        <div className="voz-cartao-botoes">
          <BotaoDoMicrofone />
          <BotaoDoFone />
          <button
            type="button"
            className="voz-botao"
            aria-label="Abrir a chamada"
            title="Abrir a chamada (microfone, saída de som e atalho)"
            onClick={() => expandirChamada(true)}
          >
            <Maximize2 aria-hidden="true" size={18} strokeWidth={1.8} />
          </button>
          <BotaoDeSair />
        </div>
      )}
    </section>
  )
}

/**
 * Na coluna, uma faixa na cor da pessoa, com contorno enquanto fala: a foto e o nome abrem o perfil, e o resto da
 * faixa, o volume. Nas outras telas só cabe o avatar: com volume, ele abre o volume, que tem o link do perfil.
 */
function Pessoa({
  pessoa,
  cor,
  comVolume,
}: {
  pessoa: Participante
  cor: string
  comVolume: boolean
}) {
  const falando = useChamada((s) => s.falando.has(pessoa.peerId))
  return (
    <li className={cn(falando && 'falando')} style={{ '--cor': cor } as CSSProperties}>
      <LinkDaPessoa foto nick={pessoa.nick}>
        <AvatarNaChamada pessoa={pessoa} cor={cor} />
      </LinkDaPessoa>
      <LinkDaPessoa nick={pessoa.nick} className="voz-cartao-nome" title={pessoa.name}>
        {pessoa.name}
      </LinkDaPessoa>
      {pessoa.muted && <MicOff aria-label="Microfone desligado" size={17} strokeWidth={2} />}
      {pessoa.deafened && <HeadphoneOff aria-label="Fone desligado" size={17} strokeWidth={2} />}
      {comVolume && <VolumeDaPessoa pessoa={pessoa} />}
    </li>
  )
}
