import { Hammer } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

/** A entrada da oficina no perfil, no meu e no dos outros. */
export function CartaoDaOficina({
  texto,
  para,
  botao,
}: {
  texto: string
  para: string
  botao: string
}) {
  return (
    <section
      aria-labelledby="pf-oficina"
      data-tour="perfil-oficina"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[18px] border bg-papiro p-5 lg:p-6"
    >
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
        <h2 id="pf-oficina" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Oficina
        </h2>
        <p className="m-0 leading-[22px] text-muted-foreground">{texto}</p>
      </div>
      <Button asChild className="max-sm:w-full">
        <Link to={para}>
          <Hammer aria-hidden="true" size={17} strokeWidth={1.8} /> {botao}
        </Link>
      </Button>
    </section>
  )
}
