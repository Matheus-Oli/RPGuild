import { Maximize2, Phone, PhoneOff } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { MAXIMO_NA_CHAMADA, useQuemEstaNaChamada } from '@/lib/api/chamada'
import { AvatarNaChamada } from './AvatarNaChamada'
import { entrarNaChamada, sairDaChamada } from './chamada'
import { coresDaChamada } from './cores'
import { expandirChamada, useChamada } from './estado'

const juntar = new Intl.ListFormat('pt-BR', { type: 'conjunction' })

/** A chamada de voz no alto da Mesa: quem está nela e o botão para entrar. */
export function CartaoDaChamada({ campanha }: { campanha: { id: string; name: string } }) {
  const naApi = useQuemEstaNaChamada(campanha.id)
  const status = useChamada((s) => (s.campanha?.id === campanha.id ? s.status : 'fora'))
  const naChamada = useChamada((s) => s.participantes)
  const pessoas = status === 'dentro' ? naChamada : naApi
  const cores = coresDaChamada(pessoas)
  const nomes = juntar.format(pessoas.map((p) => p.name))
  const cheia = status === 'fora' && pessoas.length >= MAXIMO_NA_CHAMADA

  return (
    <section className="cartao camp-entra voz-cartao" aria-label="Chamada de voz">
      <span className="rotulo-cartao">CHAMADA DE VOZ</span>
      {pessoas.length > 0 && (
        <span className="voz-cartao-avatares">
          {pessoas.map((p) => (
            <AvatarNaChamada key={p.peerId} pessoa={p} cor={cores[p.userId]} />
          ))}
        </span>
      )}
      {pessoas.length === 0 ? (
        <span className="voz-cartao-texto">
          Ninguém na chamada agora. Quem entrar primeiro avisa o grupo.
        </span>
      ) : (
        <span className="voz-cartao-texto voz-cartao-nomes" title={nomes}>
          {nomes}
        </span>
      )}
      {status === 'fora' ? (
        <Button
          type="button"
          size="linha"
          className="voz-entrar"
          disabled={cheia}
          onClick={() => entrarNaChamada(campanha)}
        >
          <Phone aria-hidden="true" size={15} strokeWidth={1.8} />
          {cheia ? 'CHAMADA CHEIA' : 'ENTRAR NA CHAMADA'}
        </Button>
      ) : (
        <span className="flex flex-wrap gap-2">
          {status === 'dentro' && (
            <Button type="button" size="linha" onClick={() => expandirChamada(true)}>
              <Maximize2 aria-hidden="true" size={15} strokeWidth={1.8} /> ABRIR
            </Button>
          )}
          <Button type="button" size="linha" variant="perigo" onClick={sairDaChamada}>
            <PhoneOff aria-hidden="true" size={15} strokeWidth={1.8} />
            {status === 'entrando' ? 'CANCELAR' : 'SAIR DA CHAMADA'}
          </Button>
        </span>
      )}
    </section>
  )
}
