import { create } from 'zustand'

/**
 * Qual ataque ou magia da ficha acabou de acertar um crítico (12.5), só na memória: `natural` é o
 * 20 do dado; `manual`, o "Tratar como crítico" do jogador (alvo Paralisado ou Inconsciente a
 * até 1,5 m). O dano daquele ataque rola crítico até rolar o dano ou rolar outro ataque.
 */
interface EstadoDosCriticos {
  criticos: Record<string, 'natural' | 'manual'>
  marcar: (id: string, tipo: 'natural' | 'manual' | null) => void
}

export const useCriticos = create<EstadoDosCriticos>()((set) => ({
  criticos: {},
  marcar: (id, tipo) =>
    set((s) => {
      const criticos = { ...s.criticos }
      if (tipo) criticos[id] = tipo
      else delete criticos[id]
      return { criticos }
    }),
}))

export const ehCritico = (id: string) => !!useCriticos.getState().criticos[id]
