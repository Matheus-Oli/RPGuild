import type { Decisao, Motivo } from '@/lib/api/moderacao'

export const MOTIVOS: { valor: Motivo; rotulo: string }[] = [
  { valor: 'copy', rotulo: 'Cópia de livro ou de outra pessoa' },
  { valor: 'offensive', rotulo: 'Conteúdo ofensivo' },
  { valor: 'spam', rotulo: 'Spam ou propaganda' },
  { valor: 'other', rotulo: 'Outro' },
]

export const nomeDoMotivo = (m: Motivo) => MOTIVOS.find((x) => x.valor === m)?.rotulo ?? 'Outro'

export const RESULTADO: Record<Decisao['action'], string> = {
  ignore: 'Denúncia ignorada',
  warn: 'Autor advertido',
  remove: 'Fora do ar',
}
