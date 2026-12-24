import { useId } from 'react'
import { useSomDosDados } from '@/features/rolagens/estado'
import { useAvisosDeMensagem } from '@/features/mensagens/useAvisosDeMensagem'
import { useBotaoDoTour } from '@/features/tours/botaoVisivel'
import { useTema } from '@/lib/tema'
import { Grupo } from './Grupo'

/** O que vale só neste navegador: avisos de mensagem, som dos dados, modo escuro e botão do tour. */
export function Preferencias({ meuId }: { meuId: string }) {
  const avisos = useAvisosDeMensagem(meuId)
  const som = useSomDosDados()
  const { tema, alternar } = useTema()
  const tour = useBotaoDoTour()
  return (
    <Grupo titulo="Preferências" tour="perfil-preferencias">
      <div className="flex flex-col">
        {avisos.estado !== 'indisponivel' && (
          <Chave
            rotulo="Avisos de mensagem"
            ligada={avisos.estado === 'ligado'}
            ocupada={avisos.mudando}
            onAlternar={avisos.alternar}
          />
        )}
        <Chave rotulo="Som dos dados" ligada={som.ligado} onAlternar={som.alternar} />
        <Chave rotulo="Modo escuro" ligada={tema === 'escuro'} onAlternar={alternar} />
        <Chave rotulo="Botão do tour" ligada={tour.visivel} onAlternar={tour.alternar} />
      </div>
    </Grupo>
  )
}

function Chave({
  rotulo,
  ligada,
  ocupada,
  onAlternar,
}: {
  rotulo: string
  ligada: boolean
  ocupada?: boolean
  onAlternar: () => void
}) {
  const id = useId()
  return (
    <div className="flex min-h-12 items-center justify-between gap-3 border-t">
      <span id={id}>{rotulo}</span>
      <button
        type="button"
        role="switch"
        className="cf-chave"
        aria-checked={ligada}
        aria-labelledby={id}
        disabled={ocupada}
        onClick={onAlternar}
      />
    </div>
  )
}
