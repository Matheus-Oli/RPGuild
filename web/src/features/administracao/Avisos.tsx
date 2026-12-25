import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { useAvisosDaAdministracao, type AvisoDaAdministracao } from '@/lib/api/administracao'
import { diaEHora } from '@/lib/datas'
import { LinhaQueAbre, Lista } from './Lista'
import { ModalDoAviso } from './ModalDoAviso'

const quandoDo = (a: AvisoDaAdministracao) =>
  a.removedAt
    ? `Retirado ${diaEHora(a.removedAt)}`
    : a.publishedAt
      ? `Publicado ${diaEHora(a.publishedAt)}`
      : `Agendado para ${diaEHora(a.publishAt)}`

/** Os avisos em pop-up para todo mundo: escrever, agendar, mudar e tirar do ar. */
export function Avisos() {
  const avisos = useAvisosDaAdministracao()
  const [aberto, setAberto] = useState<AvisoDaAdministracao | 'novo' | null>(null)
  const lista = avisos.data?.pages.flatMap((p) => p.items) ?? []
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="m-0 flex-[1_1_300px] text-muted-foreground">
          Aparecem na tela de todo mundo, uma vez, e ficam no sininho.
        </p>
        <Button type="button" className="max-sm:w-full" onClick={() => setAberto('novo')}>
          NOVO AVISO
        </Button>
      </div>
      <Lista consulta={avisos} vazia={lista.length ? null : 'Nenhum aviso ainda.'}>
        {lista.map((a) => (
          <LinhaQueAbre
            key={a.id}
            nome={a.title}
            detalhe={quandoDo(a)}
            lado={
              a.publishedAt
                ? `${a.reads} de ${a.audience} ${a.audience === 1 ? 'leu' : 'leram'}`
                : ''
            }
            aoAbrir={() => setAberto(a)}
          />
        ))}
      </Lista>
      {aberto && (
        <ModalDoAviso aviso={aberto === 'novo' ? null : aberto} onFechar={() => setAberto(null)} />
      )}
    </>
  )
}
