import { UserRoundCheck } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useProntos, type Ficha } from '@/lib/api/fichas'
import { useUsuario } from '@/lib/api/me'
import { DisponibilidadeDoPronto } from './DisponibilidadeDoPronto'
import { ModalDevolver } from './ModalDevolver'
import { useAcoesDoPronto } from './useAcoesDoPronto'

/** A faixa no topo da ficha de um personagem pronto: o que cada um pode fazer com ele. */
export function FaixaDoPronto({ ficha, mestre }: { ficha: Ficha; mestre: boolean }) {
  const meuId = useUsuario().usuario?.id
  const prontos = useProntos(ficha.campaignId)
  const { usar, ocupado } = useAcoesDoPronto(ficha.campaignId)
  const [pegando, setPegando] = useState(false)
  const pronto = prontos.data?.find((p) => p.id === ficha.id)
  const comOMestre = ficha.isNpc

  return (
    <div className="pp-faixa" role="note">
      <span className="pp-ico" aria-hidden="true">
        <UserRoundCheck size={18} strokeWidth={1.8} />
      </span>
      {mestre && comOMestre ? (
        <>
          <span className="pp-texto">
            <b>Personagem pronto.</b> O jogador que escolher passa a ser o dono desta ficha.
          </span>
          {pronto && <DisponibilidadeDoPronto campanhaId={ficha.campaignId} pronto={pronto} />}
        </>
      ) : mestre ? (
        <>
          <span className="pp-texto">
            <b>Escolhida por {ficha.owner.name}.</b> A ficha é de quem escolheu até devolver ou você
            pegar de volta.
          </span>
          <Button type="button" size="linha" onClick={() => setPegando(true)}>
            PEGAR DE VOLTA
          </Button>
          <ModalDevolver
            campanhaId={ficha.campaignId}
            ficha={ficha}
            jogador={ficha.owner.name}
            aberto={pegando}
            onFechar={() => setPegando(false)}
          />
        </>
      ) : ficha.canEdit ? (
        <span className="pp-texto">
          <b>Personagem pronto.</b> A ficha é sua e você muda o que quiser. Se desistir, devolva ao
          mestre no menu.
        </span>
      ) : (
        <JogadorEscolhe
          jaTem={!!prontos.data?.some((p) => p.takenBy?.userId === meuId)}
          carregando={!prontos.data || !meuId}
          ocupado={ocupado}
          usar={() => void usar(ficha.id, ficha.name)}
        />
      )}
    </div>
  )
}

function JogadorEscolhe({
  jaTem,
  carregando,
  ocupado,
  usar,
}: {
  jaTem: boolean
  carregando: boolean
  ocupado: boolean
  usar: () => void
}) {
  return (
    <>
      <span className="pp-texto">
        <b>Personagem pronto.</b>{' '}
        {jaTem
          ? 'Você já tem um. Devolva o atual para usar este.'
          : 'Veja a ficha à vontade. Se gostar, ela passa a ser sua.'}
      </span>
      <Button type="button" size="linha" disabled={jaTem || carregando || ocupado} onClick={usar}>
        USAR ESTA FICHA
      </Button>
    </>
  )
}
