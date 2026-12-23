import { useId } from 'react'
import { useSomDosDados } from '@/features/rolagens/estado'
import { useAvisosDeMensagem } from '@/features/mensagens/useAvisosDeMensagem'
import { useTema } from '@/lib/tema'
import { Grupo } from './Grupo'

/** O que vale só neste navegador: avisos de mensagem, som dos dados e modo escuro. */
export function Preferencias({ meuId }: { meuId: string }) {
  const avisos = useAvisosDeMensagem(meuId)
  const som = useSomDosDados()
  const { tema, alternar } = useTema()
  return (
    <Grupo titulo="Preferências">
      <div className="flex flex-col gap-3 border-t pt-3.5">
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
    <div className="flex items-center justify-between gap-3">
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
