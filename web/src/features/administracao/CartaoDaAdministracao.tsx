import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'

/** A entrada da Administração, no perfil de quem é administrador. */
export function CartaoDaAdministracao() {
  return (
    <section
      aria-labelledby="pf-administracao"
      className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[18px] border bg-papiro p-5 lg:p-6"
    >
      <div className="flex min-w-0 flex-[1_1_260px] flex-col gap-1">
        <h2 id="pf-administracao" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Administração
        </h2>
        <p className="m-0 leading-[22px] text-muted-foreground">
          As denúncias da oficina e o histórico do que você decidiu. Só você vê este cartão.
        </p>
      </div>
      <Button asChild className="max-sm:w-full">
        <Link to="/administracao">
          <ShieldCheck aria-hidden="true" size={17} strokeWidth={1.8} /> ABRIR
        </Link>
      </Button>
    </section>
  )
}
