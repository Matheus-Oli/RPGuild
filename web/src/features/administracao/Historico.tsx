import { nomeDoMotivo } from '@/features/moderacao/textos'
import { useHistorico, type AcaoDoHistorico, type Motivo } from '@/lib/api/moderacao'
import { diaEHora } from '@/lib/datas'
import { Lista } from './Lista'

const FEITO: Record<AcaoDoHistorico['type'], string> = {
  report_ignored: 'Ignorou a denúncia de',
  author_warned: 'Advertiu o autor de',
  item_removed: 'Tirou do ar',
  appeal_accepted: 'Aceitou a contestação sobre',
  appeal_denied: 'Recusou a contestação sobre',
  account_suspended: 'Suspendeu',
  account_banned: 'Baniu',
  account_unblocked: 'Desfez o bloqueio de',
  announcement_published: 'Publicou o aviso',
  announcement_scheduled: 'Agendou o aviso',
  announcement_edited: 'Mudou o aviso',
  announcement_removed: 'Tirou do ar o aviso',
}

const ehConta = (a: AcaoDoHistorico) => a.type.startsWith('account_')

/** O motivo da decisão; numa suspensão, o prazo ("7d"). */
const motivoDa = ({ type, reason }: AcaoDoHistorico) => {
  if (!reason) return null
  if (type !== 'account_suspended') return nomeDoMotivo(reason as Motivo)
  const dias = parseInt(reason, 10)
  return dias === 1 ? 'Por 1 dia' : `Por ${dias} dias`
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
              {a.targetNick && (ehConta(a) ? ` (@${a.targetNick})` : `, de @${a.targetNick}`)}
            </span>
            {(a.reason || a.comment) && (
              <span>{[motivoDa(a), a.comment].filter(Boolean).join(' · ')}</span>
            )}
          </span>
          <span className="ad-lado">{diaEHora(a.createdAt)}</span>
        </li>
      ))}
    </Lista>
  )
}
