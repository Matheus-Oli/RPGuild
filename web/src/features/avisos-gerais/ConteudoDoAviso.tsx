import { Megaphone } from 'lucide-react'

/** O título e o texto de um aviso geral, iguais no pop-up e na prévia de quem escreve. */
export function ConteudoDoAviso({
  id,
  titulo,
  texto,
  pequeno,
}: {
  id?: string
  titulo: string
  texto: string
  pequeno?: boolean
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <span className="flex items-center gap-2 text-[15px] leading-5 text-muted-foreground">
        <Megaphone aria-hidden="true" size={16} strokeWidth={1.8} className="flex-none" />
        Aviso do RPGuild
      </span>
      <h2
        id={id}
        className={
          pequeno
            ? 'm-0 text-[17px] leading-6 font-semibold [overflow-wrap:anywhere]'
            : 'm-0 font-cinzel text-[21px] leading-7 font-bold [overflow-wrap:anywhere]'
        }
      >
        {titulo}
      </h2>
      <p className="ag-texto">{texto}</p>
    </div>
  )
}
