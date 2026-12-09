import type { CSSProperties, ReactNode } from 'react'
import { IconeConflito, IconeDoEstado } from './Icones'
import type { Estado } from './regras'

export interface Mesa {
  id: string
  name: string
  cor: string
}

const RESPOSTAS: { estado: Estado; titulo: string; texto: string; estilo: CSSProperties }[] = [
  {
    estado: 'mestre',
    titulo: 'Mestre',
    texto: 'Você conduz a sessão',
    estilo: { background: 'var(--azul-escuro)', color: 'var(--papiro)' },
  },
  {
    estado: 'going',
    titulo: 'Vou',
    texto: 'Presença confirmada',
    estilo: { background: 'var(--azul-escuro)', color: 'var(--papiro)' },
  },
  {
    estado: 'maybe',
    titulo: 'Talvez',
    texto: 'Ainda não tem certeza',
    estilo: { background: 'rgb(var(--azul-escuro-rgb) / 0.2)', color: 'var(--azul-escuro)' },
  },
  {
    estado: 'pending',
    titulo: 'Sem resposta',
    texto: 'Falta responder o convite',
    estilo: {
      background: 'var(--papiro)',
      border: '1.5px solid var(--azul-escuro)',
      color: 'var(--azul-escuro)',
    },
  },
  {
    estado: 'not_going',
    titulo: 'Não vou',
    texto: 'Você recusou o convite',
    estilo: {
      border: '1.5px solid rgb(var(--tinta-rgb) / 0.3)',
      color: 'rgb(var(--tinta-rgb) / 0.6)',
    },
  },
]

function Item({
  icone,
  estilo,
  titulo,
  texto,
}: {
  icone: ReactNode
  estilo: CSSProperties
  titulo: string
  texto: string
}) {
  return (
    <li className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="box-border flex size-[38px] flex-none items-center justify-center rounded-xl"
        style={estilo}
      >
        {icone}
      </span>
      <span className="flex flex-col leading-[18px]">
        <span className="font-semibold">{titulo}</span>
        <span className="text-[13px] text-muted-foreground">{texto}</span>
      </span>
    </li>
  )
}

/** "Minhas mesas" (a cor de cada campanha) e "Sua resposta" (o que cada ícone quer dizer). */
export function Legenda({ mesas }: { mesas: Mesa[] }) {
  return (
    <>
      <div className="flex flex-col gap-2.5" data-tour="agenda-mesas">
        <span className="font-cinzel text-[15px] font-bold">Minhas mesas</span>
        {mesas.length > 0 ? (
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[15px]">
            {mesas.map((m) => (
              <li key={m.id} className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="size-3.5 flex-none rounded"
                  style={{ background: m.cor }}
                />
                <span className="min-w-0 break-words">{m.name}</span>
              </li>
            ))}
          </ul>
        ) : (
          <span className="text-[15px] text-muted-foreground">Nenhuma campanha ainda.</span>
        )}
      </div>
      <div className="flex flex-col gap-2.5" data-tour="agenda-resp">
        <span className="font-cinzel text-[15px] font-bold">Sua resposta</span>
        <ul className="m-0 flex list-none flex-col gap-3 p-0 text-[15px]">
          {RESPOSTAS.map((r) => (
            <Item
              key={r.estado}
              icone={<IconeDoEstado estado={r.estado} tamanho={22} cheio />}
              estilo={r.estilo}
              titulo={r.titulo}
              texto={r.texto}
            />
          ))}
          <Item
            icone={<IconeConflito tamanho={22} strokeWidth={1.7} />}
            estilo={{ background: 'rgb(var(--terracota-rgb) / 0.14)', color: 'var(--terracota)' }}
            titulo="Conflito"
            texto="Bate com outra sessão sua"
          />
        </ul>
      </div>
    </>
  )
}
