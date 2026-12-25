import { Link, useParams } from 'react-router'
import { EstadoVazio } from '@/components/comum/EstadoVazio'
import { CartaoForaDoAr } from '@/components/comum/ForaDoAr'
import { Pagina } from '@/components/comum/Pagina'
import { TituloDaPagina } from '@/components/comum/TituloDaPagina'
import { Button } from '@/components/ui/button'
import { useAvisoGeral } from '@/lib/api/administracao'
import { useErroDeQueda } from '@/lib/api/useErroDeQueda'
import { diaEHora } from '@/lib/datas'

/** Um aviso geral aberto pelo sininho (`/avisos/:id`). */
export function AvisoPage() {
  const { id = '' } = useParams()
  const { data: aviso, error } = useAvisoGeral(id)
  const queda = useErroDeQueda(error)

  if (!aviso) {
    return (
      <Pagina>
        {error && !queda ? (
          <EstadoVazio
            titulo="Este aviso saiu do ar"
            texto="Ele foi retirado, ou o link está incompleto."
            acoes={
              <Button asChild>
                <Link to="/">IR PARA A INÍCIO</Link>
              </Button>
            }
          />
        ) : (
          <CartaoForaDoAr />
        )}
      </Pagina>
    )
  }

  return (
    <Pagina>
      <article className="mx-auto flex max-w-[680px] flex-col gap-5">
        <div className="flex flex-col gap-1">
          <TituloDaPagina className="[&_h1]:[overflow-wrap:anywhere]">{aviso.title}</TituloDaPagina>
          <p className="m-0 text-muted-foreground">
            Aviso do RPGuild, {diaEHora(aviso.publishedAt)}
          </p>
        </div>
        <p className="ag-texto rounded-[18px] border bg-papiro p-5 lg:p-6">{aviso.text}</p>
      </article>
    </Pagina>
  )
}
