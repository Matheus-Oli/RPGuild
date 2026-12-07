import { Brain } from 'lucide-react'
import { useEffect } from 'react'
import { avisar } from '@/lib/avisos'
import { BotoesDeNivel } from '../nivel/BotoesDeNivel'
import { useDnd } from '../useDnd'
import { BotaoDeAjustes } from './Ajustes'
import { BotoesDeDescanso } from './Descansos'
import { estaIncapacitado } from './regras'
import { semConcentracao, useUso } from './useUso'

/**
 * Desliga sozinho o que o motor sabe que acabou (12.4, 12.12): `incapacitated` (alguma condição
 * que inclui Incapacitado) e `heavyArmor` (armadura pesada equipada) nas ativações; a concentração
 * acaba com Incapacitado ou com 0 PV. Os outros `endsWhen` ficam manuais, com o texto à vista.
 */
function useEncerramentosAutomaticos() {
  const { dados: d, mudarDados, podeEditar } = useDnd()
  const { n, nomeDaConcentracao } = useUso()
  const incapacitado = estaIncapacitado(d)

  useEffect(() => {
    if (!podeEditar) return
    const acabaram = n.ativacoes.filter(
      (a) =>
        a.ligada &&
        ((incapacitado && a.ativacao.endsWhen?.includes('incapacitated')) ||
          (n.armaduraPesada && a.ativacao.endsWhen?.includes('heavyArmor'))),
    )
    const concentracaoAcabou = !!d.concentration && (incapacitado || d.hp.current === 0)
    if (!acabaram.length && !concentracaoAcabou) return
    const ids = new Set(acabaram.map((a) => a.id))
    mudarDados((agora) => {
      const ativacoes = agora.activations.map((a) => (ids.has(a.id) ? { ...a, active: false } : a))
      const c = agora.concentration
      const cai = concentracaoAcabou || (c?.kind === 'activation' && ids.has(c.id))
      return cai
        ? semConcentracao({ ...agora, activations: ativacoes })
        : { activations: ativacoes }
    })
    for (const a of acabaram)
      avisar(
        `${a.nome} encerrada: ${
          incapacitado && a.ativacao.endsWhen?.includes('incapacitated')
            ? 'você ficou Incapacitado'
            : 'você está de armadura pesada'
        }.`,
      )
    if (concentracaoAcabou)
      avisar(
        `Concentração em ${nomeDaConcentracao ?? 'uma magia'} encerrada: ${
          d.hp.current === 0 ? 'você caiu a 0 PV' : 'você ficou Incapacitado'
        }.`,
      )
  }, [d, n, incapacitado, podeEditar, mudarDados, nomeDaConcentracao])
}

/** A concentração ativa, com o botão de encerrar. */
function Concentracao() {
  const { nomeDaConcentracao, encerrarConcentracao } = useUso()
  const { podeEditar } = useDnd()
  if (!nomeDaConcentracao) return null
  return (
    <span className="cn-chip" role="status">
      <Brain aria-hidden="true" size={15} strokeWidth={1.8} />
      Concentrando: <b>{nomeDaConcentracao}</b>
      {podeEditar && (
        <button type="button" className="bj-link" onClick={() => encerrarConcentracao()}>
          Encerrar
        </button>
      )}
    </span>
  )
}

/** O que fica no cabeçalho da ficha: descansos, subir de nível e a concentração ativa. */
export function AcoesDoPersonagem() {
  useEncerramentosAutomaticos()
  return (
    <>
      <span className="nv-acoes">
        <BotoesDeDescanso />
        <BotoesDeNivel />
        <BotaoDeAjustes />
      </span>
      <Concentracao />
    </>
  )
}
