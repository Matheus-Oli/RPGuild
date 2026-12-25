import { ConteudoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { sistemaETipo, tipoDoItem } from '@/features/oficina/filtros'
import type { CriacaoDenunciada, Decisao } from '@/lib/api/moderacao'
import { comoCriacao } from '@/lib/api/oficina'

/** A criação por inteiro, com o sistema e o autor. */
export function CriacaoInteira({ criacao: c }: { criacao: CriacaoDenunciada | Decisao }) {
  const tipo = tipoDoItem(c)
  return (
    <>
      <span className="hb-estado flex-wrap">
        {sistemaETipo(c)}
        {c.author ? ` · de ${c.author.name} (@${c.author.nick})` : ' · conta excluída'}
      </span>
      {tipo && <ConteudoDaCriacao resumo={tipo.resumir(comoCriacao(c))} ver="inteira" />}
    </>
  )
}
