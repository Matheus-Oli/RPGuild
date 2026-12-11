import { useQueries } from '@tanstack/react-query'
import { desNaOrdem, temArmaDeFogo } from '@/features/fichas/sistemas/coc/combate'
import { lerDados } from '@/features/fichas/sistemas/coc/dados'
import { consultaDaFicha, useFichas } from '@/lib/api/fichas'

/**
 * Call of Cthulhu: a ordem de ataque da rodada (p. 102), da maior DES para a menor, com as fichas
 * da campanha (jogadores e NPCs do mestre). Quem tem arma de fogo aparece também com DES + 50, que
 * vale quando ela já está pronta.
 */
export function OrdemDeCombate({ campanhaId }: { campanhaId: string }) {
  const fichas = useFichas(campanhaId)
  const detalhes = useQueries({ queries: (fichas.data ?? []).map((f) => consultaDaFicha(f.id)) })
  const linhas = detalhes
    .flatMap((q) => (q.data ? [q.data] : []))
    .map((f) => {
      const d = lerDados(f.data)
      return {
        id: f.id,
        nome: f.name,
        npc: f.isNpc,
        des: desNaOrdem(d, false),
        comArma: temArmaDeFogo(d) ? desNaOrdem(d, true) : null,
      }
    })
    .sort((a, b) => (b.comArma ?? b.des) - (a.comArma ?? a.des) || b.des - a.des)
  if (!linhas.length) return null
  return (
    <div className="bj-ordem">
      <span className="lb">Ordem por DES</span>
      <ol className="bj-ordem-l num">
        {linhas.map((l) => (
          <li key={l.id}>
            <span>
              {l.nome}
              {l.npc && <small> · NPC</small>}
            </span>
            <span title={l.comArma ? 'DES + 50 com a arma de fogo já pronta' : undefined}>
              {l.des}
              {l.comArma && <small> ({l.comArma} com arma pronta)</small>}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
