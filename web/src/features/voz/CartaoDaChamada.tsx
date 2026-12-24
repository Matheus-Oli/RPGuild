import { HeadphoneOff, Maximize2, MicOff, Phone, PhoneOff, Volume2 } from 'lucide-react'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { MAXIMO_NA_CHAMADA, useQuemEstaNaChamada } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { entrarNaChamada, sairDaChamada } from './chamada'
import { BotaoDeSair, BotaoDoFone, BotaoDoMicrofone } from './Controles'
import { coresDaChamada } from './cores'
import { expandirChamada, useCartaoNaTela, useChamada } from './estado'

const juntar = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/**
 * O chat de voz: quem está nele e o botão para entrar ou os controles. É uma coluna à esquerda do Chat da campanha
 * no PC e uma faixa em cima da conversa no celular e na página Mensagens.
 */
export function CartaoDaChamada({ campanha }: { campanha: { id: string; name: string } }) {
  const naApi = useQuemEstaNaChamada(campanha.id)
  const status = useChamada((s) => (s.campanha?.id === campanha.id ? s.status : 'fora'))
  const naChamada = useChamada((s) => s.participantes)
  const pessoas = status === 'dentro' ? naChamada : naApi
  const cores = coresDaChamada(pessoas)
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
    <section className="voz-cartao" aria-label="Chat de voz">
      <h2 className="voz-cartao-titulo">
        <Volume2 aria-hidden="true" size={20} strokeWidth={1.7} /> Chat de voz
      </h2>
      {pessoas.length === 0 ? (
        <p className="voz-cartao-texto">Ninguém agora. Quem entrar primeiro avisa o grupo.</p>
      ) : (
        <>
          <ul className="voz-cartao-lista">
            {pessoas.map((p) => (
              <li key={p.peerId}>
                <AvatarNaChamada pessoa={p} cor={cores[p.userId]} />
                <span className="voz-cartao-nome" title={p.name}>
                  {p.name}
                </span>
                {p.muted && <MicOff aria-label="Microfone desligado" size={16} strokeWidth={1.8} />}
                {p.deafened && (
                  <HeadphoneOff aria-label="Fone desligado" size={16} strokeWidth={1.8} />
                )}
              </li>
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
            title="Abrir a chamada (volume de cada um, microfone, saída de som e atalho)"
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
