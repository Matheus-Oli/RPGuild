import { avisar } from '@/lib/avisos'
import type { Remendo } from '../../../remendo'
import type { DadosDnd2024 } from '../dados'
import { magiaNaFicha, type AtivacaoDaFicha, type Catalogo, type Numeros } from '../motor'
import { buscar } from '../motor/catalogo'
import { useCatalogo, useDnd, useNumeros } from '../useDnd'
import { comAtivacao, pagarCusto, pvTemporarioDaAtivacao, type PlanoDeCusto } from './regras'

/** O id de uma magia concedida (Marca do Caçador pelo Inimigo Favorito), que não está na lista de magias. */
export const idDaConcedida = (slug: string) => `concedida:${slug}`

/** O remendo que encerra a concentração e desliga as ativações que dependiam dela. */
export const semConcentracao = (d: DadosDnd2024): Remendo<DadosDnd2024> => ({
  concentration: null,
  activations: d.activations.map((a) => (a.concentration ? { ...a, active: false } : a)),
})

/** O nome do que a ficha concentra ("Bênção", "Marca do Caçador"), ou null sem concentração. */
export function nomeDaConcentracao(d: DadosDnd2024, n: Numeros, cat: Catalogo | undefined) {
  const c = d.concentration
  if (!c) return null
  if (c.kind === 'activation') return n.ativacoes.find((a) => a.id === c.id)?.nome ?? 'uma ação'
  const magia = d.spellcasting.spells.find((m) => m.id === c.id)
  if (magia) return magiaNaFicha(magia, cat, n.nivel).name
  if (c.id.startsWith('concedida:')) {
    const slug = c.id.slice('concedida:'.length)
    return (cat && buscar(cat, 'spell', slug)?.name) || slug
  }
  return 'uma magia'
}

/** O que gastou ao pagar um custo, em texto ("gastou 1 Fúria"). */
function textoDoGasto(plano: PlanoDeCusto, nivel?: number) {
  if (plano.tipo === 'recurso') return `Gastou ${plano.quantidade} de ${plano.nome}.`
  if (plano.tipo === 'espaco')
    return nivel === 0 ? 'Gastou um espaço de Pacto.' : `Gastou um espaço de nível ${nivel}.`
  return ''
}

/**
 * Ligar e desligar ações com ativação e encerrar a concentração (12.4 e 12.12): a ficha só
 * guarda `activations`, `concentration` e o que foi gasto; os efeitos entram no motor.
 */
export function useUso() {
  const { dados: d, mudarDados } = useDnd()
  const n = useNumeros()
  const cat = useCatalogo()

  const encerrarConcentracao = (motivo?: string) => {
    const nome = nomeDaConcentracao(d, n, cat)
    mudarDados((agora) => semConcentracao(agora))
    if (nome) avisar(`Concentração em ${nome} encerrada${motivo ? ` ${motivo}` : ''}.`)
  }

  /** Liga a ativação pagando o custo já escolhido (`nivel`: 0 = espaço de Pacto). */
  const ligar = (a: AtivacaoDaFicha, plano: PlanoDeCusto, nivel?: number) => {
    const ativ = a.ativacao
    const temp = pvTemporarioDaAtivacao(a, n.nivel, n.proficiencia.valor)
    const encerraAAtual = (ativ.concentration || ativ.blocksConcentration) && !!d.concentration
    mudarDados((agora) => {
      const base: DadosDnd2024 = encerraAAtual
        ? {
            ...agora,
            activations: semConcentracao(agora).activations as DadosDnd2024['activations'],
          }
        : agora
      const rem: Remendo<DadosDnd2024> = {
        ...pagarCusto(agora, plano, nivel),
        activations: comAtivacao(base, ativ.id, true, ativ.concentration),
      }
      if (ativ.concentration)
        rem.concentration = {
          kind: a.via === 'magia' ? 'spell' : 'activation',
          id: a.via === 'magia' ? (a.magiaId ?? ativ.id) : ativ.id,
        }
      else if (ativ.blocksConcentration && agora.concentration) rem.concentration = null
      if (temp > agora.hp.temp) rem.hp = { temp }
      return rem
    })
    const partes = [`${a.nome} ligada.`, textoDoGasto(plano, nivel)]
    if (temp > 0)
      partes.push(
        temp > d.hp.temp
          ? `PV temporários: ${temp}.`
          : `Você já tem ${d.hp.temp} PV temporários (fica o maior).`,
      )
    avisar(partes.filter(Boolean).join(' '))
  }

  const desligar = (a: AtivacaoDaFicha) => {
    mudarDados((agora) => {
      const emConcentracao =
        agora.concentration &&
        (agora.concentration.kind === 'activation'
          ? agora.concentration.id === a.id
          : agora.concentration.id === a.magiaId)
      return {
        activations: comAtivacao(agora, a.id, false),
        ...(emConcentracao ? { concentration: null } : {}),
      }
    })
  }

  return {
    n,
    cat,
    nomeDaConcentracao: nomeDaConcentracao(d, n, cat),
    encerrarConcentracao,
    ligar,
    desligar,
  }
}
