import { nomeDoMotivo } from '@/features/moderacao/textos'
import { useHistorico, type AcaoDoHistorico } from '@/lib/api/moderacao'
import { diaEHora } from '@/lib/datas'
import { Lista } from './Lista'

const FEITO: Record<AcaoDoHistorico['type'], string> = {
  report_ignored: 'Ignorou a denúncia de',
  author_warned: 'Advertiu o autor de',
  item_removed: 'Tirou do ar',
  appeal_accepted: 'Aceitou a contestação sobre',
  appeal_denied: 'Recusou a contestação sobre',
}

/** Tudo o que a administração fez, do mais novo ao mais antigo. */
export function Historico() {
  const historico = useHistorico()
  const acoes = historico.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <Lista
      consulta={historico}
      vazia={acoes.length ? null : 'O que você decidir aparece aqui, com data e motivo.'}
    >
      {acoes.map((a) => (
        <li key={a.id} className="ad-linha">
          <span className="ad-texto">
            <span className="ad-feito">
              {FEITO[a.type] ?? 'Mexeu em'} <strong>{a.target}</strong>
              {a.targetNick && `, de @${a.targetNick}`}
            </span>
            {(a.reason || a.comment) && (
              <span>
                {[a.reason && nomeDoMotivo(a.reason), a.comment].filter(Boolean).join(' · ')}
              </span>
            )}
          </span>
          <span className="ad-lado">{diaEHora(a.createdAt)}</span>
        </li>
      ))}
    </Lista>
  )
}
