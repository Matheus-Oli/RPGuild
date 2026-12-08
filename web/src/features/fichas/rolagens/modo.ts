import type { ModoDaRolagem } from '@/lib/api/rolagens'
import type { TesteDaFicha } from '../sistemas/tipos'

/**
 * O modo final de um d20 (12.6): o seletor Normal/Vantagem/Desvantagem da bandeja, as vantagens e
 * desvantagens das condições, das ativações e dos itens contam todas juntas; com pelo menos uma de
 * cada, a rolagem fica normal (várias vantagens não somam).
 */
export interface TesteResolvido {
  mode: ModoDaRolagem
  /** "Vantagem: seletor; Desvantagem: Envenenado → normal"; vazio sem nenhuma. */
  resumo: string
  /** "Falha automática (Paralisado)"; vazio sem nenhuma. */
  falha: string
  /** O que vai para a API como descrição: o teste e os motivos. */
  descricao: string
}

export function resolverTeste(teste: TesteDaFicha, seletor: ModoDaRolagem): TesteResolvido {
  const vantagens = [...(seletor === 'advantage' ? ['seletor'] : []), ...(teste.vantagens ?? [])]
  const desvantagens = [
    ...(seletor === 'disadvantage' ? ['seletor'] : []),
    ...(teste.desvantagens ?? []),
  ]
  const mode: ModoDaRolagem = !teste.usaD20
    ? 'normal'
    : vantagens.length && !desvantagens.length
      ? 'advantage'
      : desvantagens.length && !vantagens.length
        ? 'disadvantage'
        : 'normal'
  const partes = [
    vantagens.length ? `Vantagem: ${vantagens.join(', ')}` : '',
    desvantagens.length ? `Desvantagem: ${desvantagens.join(', ')}` : '',
  ].filter(Boolean)
  const resumo =
    partes.length === 0
      ? ''
      : vantagens.length && desvantagens.length
        ? `${partes.join('; ')} → normal`
        : partes[0]
  const falha = teste.falhaAutomatica?.length
    ? `Falha automática (${teste.falhaAutomatica.join(', ')})`
    : ''
  // Na descrição: o que muda o resultado ("Falha automática") e o motivo da vantagem ou desvantagem.
  const descricao = [teste.label, falha, resumo].filter(Boolean).join(' · ')
  return { mode, resumo, falha, descricao: descricao.slice(0, 200) }
}

/**
 * O texto do botão de rolar ao passar o mouse: a fórmula, a combinação de modos ("Vantagem:
 * seletor; Desvantagem: Envenenado → normal"), a falha automática e cada bônus com a origem.
 */
export function tituloDoTeste(teste: TesteDaFicha, seletor: ModoDaRolagem) {
  const r = resolverTeste(teste, seletor)
  const linha = [`Rolar ${teste.formula}`, r.resumo, r.falha].filter(Boolean).join(' · ')
  return [linha, ...(teste.detalhes ?? [])].join('\n')
}
