import { Pencil } from 'lucide-react'
import { useId, useState } from 'react'
import { EscolhaDaCorDosDados } from '@/components/comum/EscolhaDaCorDosDados'
import { FotoDoDado } from '@/components/comum/FotoDoDado'
import { Button } from '@/components/ui/button'
import {
  MATERIAIS,
  TEXTURAS,
  useCorDosDados,
  type DadoLivre,
  type MaterialDoDado,
  type TexturaDoDado,
} from '@/lib/corDosDados'
import { cn } from '@/lib/utils'

interface DadosProps {
  aberto: boolean
  onAbrir: () => void
  onFechar: () => void
}

/** Os dados prontos, o último personalizado ("Seu dado") e o Personalizar. */
export function Dados({ aberto, onAbrir, onFechar }: DadosProps) {
  return (
    <section
      aria-labelledby="pf-dados"
      className="flex flex-col gap-4 rounded-[18px] border bg-papiro p-5 lg:p-6"
    >
      <div className="flex flex-col gap-1">
        <div className="flex items-start justify-between gap-3">
          <h2 id="pf-dados" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Dados
          </h2>
          {!aberto && (
            <button type="button" onClick={onAbrir} className="pf-link">
              <Pencil aria-hidden="true" size={15} strokeWidth={2} /> Personalizar
            </button>
          )}
        </div>
        <span className="text-[15px] leading-5 text-muted-foreground">
          Quem está na mesa com você vê o seu dado.
        </span>
      </div>
      <EscolhaDaCorDosDados className="pf-dados" onPersonalizar={onAbrir} />
      {aberto ? (
        <Personalizar onFechar={onFechar} />
      ) : (
        <span className="text-[15px] leading-5 text-muted-foreground">
          Seu último dado personalizado fica guardado em "Seu dado", mesmo se você escolher outro.
        </span>
      )}
    </section>
  )
}

/** Monta o dado: nada vai para a conta até SALVAR DADO. */
function Personalizar({ onFechar }: { onFechar: () => void }) {
  const { escolher, meuDado } = useCorDosDados()
  const [dado, setDado] = useState<DadoLivre>(meuDado)
  const mudar = (parte: Partial<DadoLivre>) => setDado((d) => ({ ...d, ...parte }))
  const neon = dado.material === 'neon'

  return (
    <div className="grid gap-x-7 gap-y-5 border-t pt-5 md:grid-cols-[230px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col items-center gap-5 self-center">
        <FotoDoDado escolha={dado} className="pf-previa" />
        <div className="grid w-full max-w-[300px] grid-cols-2 gap-3 md:w-auto md:grid-cols-1">
          <Cor rotulo="Cor do dado" valor={dado.cor} aoMudar={(cor) => mudar({ cor })} />
          <Cor
            rotulo="Cor dos números"
            valor={neon ? dado.cor : dado.numeros}
            desligada={neon}
            aoMudar={(numeros) => mudar({ numeros })}
          />
        </div>
        {neon && (
          <span className="max-w-[230px] text-center text-[15px] leading-5 text-muted-foreground">
            No Neon, a cor do dado acende os números.
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Opcoes<TexturaDoDado>
          rotulo="Textura"
          tipo="textura"
          opcoes={TEXTURAS}
          valor={dado.textura}
          aoMudar={(textura) => mudar({ textura })}
          className="pf-texturas"
        />
        <Opcoes<MaterialDoDado>
          rotulo="Material"
          tipo="material"
          opcoes={MATERIAIS}
          valor={dado.material}
          aoMudar={(material) => mudar({ material })}
          className="pf-materiais"
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 md:col-span-2">
        <button type="button" onClick={onFechar} className="pf-link perigo min-h-11">
          Cancelar
        </button>
        <Button
          type="button"
          onClick={() => {
            escolher(dado)
            onFechar()
          }}
        >
          SALVAR DADO
        </Button>
      </div>
    </div>
  )
}

function Cor({
  rotulo,
  valor,
  desligada,
  aoMudar,
}: {
  rotulo: string
  valor: string
  desligada?: boolean
  aoMudar: (cor: string) => void
}) {
  return (
    <label
      className={cn(
        'flex flex-col gap-1.5 text-center text-[15px] md:flex-row-reverse md:items-center md:justify-end md:gap-3 md:text-left md:text-[16px]',
        desligada && 'opacity-50',
      )}
    >
      <span className="font-semibold">{rotulo}</span>
      <input
        type="color"
        value={valor}
        disabled={desligada}
        onChange={(e) => aoMudar(e.target.value)}
        className="h-11 w-full cursor-pointer rounded-[10px] border bg-papiro p-1 disabled:cursor-not-allowed md:w-14 md:flex-none"
      />
    </label>
  )
}

interface OpcoesProps<T extends string> {
  rotulo: string
  /** O começo do nome das miniaturas em `public/img/dados/`. */
  tipo: 'textura' | 'material'
  opcoes: readonly { id: T; nome: string }[]
  valor: T
  aoMudar: (id: T) => void
  className: string
}

/** Rádios de verdade com uma miniatura 3D em cada um: as setas do teclado trocam a escolha. */
function Opcoes<T extends string>({
  rotulo,
  tipo,
  opcoes,
  valor,
  aoMudar,
  className,
}: OpcoesProps<T>) {
  const nome = useId()
  return (
    <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0">
      <legend className="mb-2 p-0 font-semibold">{rotulo}</legend>
      <div className={className}>
        {opcoes.map((o) => (
          <label key={o.id} className="cd-opcao">
            <input
              type="radio"
              name={nome}
              className="sr-only"
              checked={valor === o.id}
              onChange={() => aoMudar(o.id)}
            />
            <span aria-hidden="true" className="cd-foto">
              <img
                src={`/img/dados/${tipo}-${o.id}.webp`}
                alt=""
                width={160}
                height={160}
                loading="lazy"
                draggable={false}
              />
            </span>
            <span className="cd-nome">{o.nome}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
