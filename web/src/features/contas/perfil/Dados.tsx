import { Pencil, Trash2, Volume2 } from 'lucide-react'
import { useId, useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { EscolhaDaCorDosDados } from '@/components/comum/EscolhaDaCorDosDados'
import { ouvirSom } from '@/components/comum/somDoDado'
import { Button } from '@/components/ui/button'
import { MAXIMO_DE_DADOS_SALVOS } from '@/lib/api/preferencias'
import {
  escolhaDoTexto,
  FONTES,
  MATERIAIS,
  SOM_DO_MATERIAL,
  SONS,
  textoDaEscolha,
  TEXTURAS,
  useCorDosDados,
  type DadoLivre,
  type FonteDoDado,
  type MaterialDoDado,
  type SomDoDado,
  type TexturaDoDado,
} from '@/lib/corDosDados'
import { useCelular } from '@/lib/useCelular'
import { cn } from '@/lib/utils'
import { DadoGirando } from './DadoGirando'
import { SeletorDeCor } from './SeletorDeCor'

interface DadosProps {
  aberto: boolean
  onAbrir: () => void
  onFechar: () => void
}

/** Os dados prontos, os que a pessoa personalizou e o formulário para criar ou editar um. */
export function Dados({ aberto, onAbrir, onFechar }: DadosProps) {
  const { escolha, salvos, excluir } = useCorDosDados()
  /** O dado guardado que está sendo editado; sem ele, o formulário cria um novo. */
  const [editado, setEditado] = useState<DadoLivre>()
  const [excluindo, setExcluindo] = useState<string>()
  const emUso = textoDaEscolha(escolha)
  // Para excluir um dado é preciso escolhê-lo: depois, a pessoa volta para o que usava antes dele.
  const [uso, setUso] = useState<{ agora: string; antes?: string }>({ agora: emUso })
  if (uso.agora !== emUso) setUso({ agora: emUso, antes: uso.agora })
  const anterior =
    uso.antes &&
    (escolhaDoTexto(uso.antes).tipo === 'pronta' ||
      salvos.some((d) => textoDaEscolha(d) === uso.antes))
      ? uso.antes
      : undefined
  const atual = salvos.find((d) => textoDaEscolha(d) === emUso)
  const cheio = salvos.length >= MAXIMO_DE_DADOS_SALVOS
  const abrir = (dado?: DadoLivre) => {
    setEditado(dado)
    setExcluindo(undefined)
    onAbrir()
  }

  return (
    <section
      aria-labelledby="pf-dados"
      data-tour="perfil-dados"
      className="flex flex-col gap-4 rounded-[18px] border bg-papiro p-5 lg:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="pf-dados" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Dados
        </h2>
        <span className="text-[15px] leading-5 text-muted-foreground">
          Quem está na mesa com você vê o seu dado.
        </span>
      </div>
      <EscolhaDaCorDosDados
        className="pf-dados"
        onNovo={aberto || cheio ? undefined : () => abrir()}
      />
      {aberto ? (
        <Personalizar editado={editado} onFechar={onFechar} />
      ) : (
        <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-5 gap-y-2">
          <span className="text-[15px] leading-5 text-muted-foreground">
            {salvos.length === 0
              ? `Crie até ${MAXIMO_DE_DADOS_SALVOS} dados do seu jeito.`
              : cheio
                ? `Você guardou ${MAXIMO_DE_DADOS_SALVOS} dados, o máximo. Para criar outro, exclua um.`
                : `${salvos.length} de ${MAXIMO_DE_DADOS_SALVOS} dados guardados.`}
          </span>
          {atual &&
            (excluindo === emUso ? (
              <div role="group" aria-label="Excluir o dado" className="flex items-center gap-5">
                <span className="text-[15px]">Excluir este dado?</span>
                <button
                  type="button"
                  autoFocus
                  className="pf-link"
                  onClick={() => setExcluindo(undefined)}
                >
                  Manter
                </button>
                <button
                  type="button"
                  className="pf-link perigo"
                  onClick={() => {
                    excluir(atual, anterior)
                    setExcluindo(undefined)
                  }}
                >
                  Excluir
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-5">
                <button type="button" className="pf-link" onClick={() => abrir(atual)}>
                  <Pencil aria-hidden="true" size={15} strokeWidth={2} /> Editar
                </button>
                <button
                  type="button"
                  className="pf-link perigo"
                  onClick={() => setExcluindo(emUso)}
                >
                  <Trash2 aria-hidden="true" size={15} strokeWidth={2} /> Excluir
                </button>
              </div>
            ))}
        </div>
      )}
    </section>
  )
}

/** Monta o dado: nada vai para a conta até SALVAR DADO. */
function Personalizar({ editado, onFechar }: { editado?: DadoLivre; onFechar: () => void }) {
  const { guardar, modelo } = useCorDosDados()
  const [dado, setDado] = useState<DadoLivre>(editado ?? modelo)
  const mudar = (parte: Partial<DadoLivre>) => setDado((d) => ({ ...d, ...parte }))
  const neon = dado.material === 'neon'

  return (
    <div className="grid gap-x-7 gap-y-5 border-t pt-5 md:grid-cols-[230px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col items-center gap-5 self-center">
        <DadoGirando escolha={dado} />
        <div className="grid w-full max-w-[300px] grid-cols-2 gap-3 md:w-auto md:grid-cols-1">
          <Cor
            rotulo="Cor do dado"
            valor={dado.cor}
            comACor={(cor) => ({ ...dado, cor })}
            aoMudar={(cor) => mudar({ cor })}
          />
          <Cor
            rotulo="Cor dos números"
            valor={neon ? dado.cor : dado.numeros}
            desligada={neon}
            comACor={(numeros) => ({ ...dado, numeros })}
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
          className="pf-texturas"
        />
        <Opcoes<FonteDoDado>
          rotulo="Fonte dos números"
          tipo="fonte"
          opcoes={FONTES}
          valor={dado.fonte}
          aoMudar={(fonte) => mudar({ fonte })}
          className="pf-texturas"
        />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex items-center justify-between gap-3">
            <span className="font-semibold">Som do dado</span>
            <button
              type="button"
              className="pf-link"
              onClick={() => ouvirSom(dado.som ?? SOM_DO_MATERIAL[dado.material])}
            >
              <Volume2 aria-hidden="true" size={15} strokeWidth={2} /> Ouvir
            </button>
          </div>
          <Escolha
            rotulo="Som do dado"
            formato="botoes"
            compacta
            vazia="Do material"
            opcoes={SONS.map((s) => ({ valor: s.id, rotulo: s.nome }))}
            valor={dado.som ?? ''}
            aoMudar={(valor) => {
              const som = (valor || undefined) as SomDoDado | undefined
              mudar({ som })
              ouvirSom(som ?? SOM_DO_MATERIAL[dado.material])
            }}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-x-5 gap-y-2 md:col-span-2">
        <button type="button" onClick={onFechar} className="pf-link perigo min-h-11">
          Cancelar
        </button>
        <Button
          type="button"
          onClick={() => {
            guardar(dado, editado)
            onFechar()
          }}
        >
          SALVAR DADO
        </Button>
      </div>
    </div>
  )
}

interface CorProps {
  rotulo: string
  valor: string
  desligada?: boolean
  /** Como o dado fica com outra cor aqui (a prévia do seletor do celular). */
  comACor: (cor: string) => DadoLivre
  aoMudar: (cor: string) => void
}

/** No PC, o seletor do navegador; no celular, o do site, porque o do Android não tem campo hex. */
function Cor({ rotulo, valor, desligada, comACor, aoMudar }: CorProps) {
  const id = useId()
  const celular = useCelular()
  const [aberto, setAberto] = useState(false)
  const caixa =
    'h-11 w-full cursor-pointer rounded-[10px] border bg-papiro p-1 disabled:cursor-not-allowed md:w-14 md:flex-none'
  return (
    <div
      className={cn(
        'flex flex-col gap-1.5 text-center text-[15px] md:flex-row-reverse md:items-center md:justify-end md:gap-3 md:text-left md:text-[16px]',
        desligada && 'opacity-50',
      )}
    >
      <label htmlFor={id} className="font-semibold">
        {rotulo}
      </label>
      {celular ? (
        <button
          id={id}
          type="button"
          disabled={desligada}
          aria-haspopup="dialog"
          aria-label={`${rotulo}: ${valor}`}
          onClick={() => setAberto(true)}
          className={caixa}
        >
          <span className="block size-full rounded-[6px]" style={{ background: valor }} />
        </button>
      ) : (
        <input
          id={id}
          type="color"
          value={valor}
          disabled={desligada}
          onChange={(e) => aoMudar(e.target.value)}
          className={caixa}
        />
      )}
      <SeletorDeCor
        rotulo={rotulo}
        aberto={celular && aberto}
        valor={valor}
        comACor={comACor}
        onFechar={() => setAberto(false)}
        onUsar={(cor) => {
          aoMudar(cor)
          setAberto(false)
        }}
      />
    </div>
  )
}

interface OpcoesProps<T extends string> {
  rotulo: string
  /** O começo do nome das miniaturas em `public/img/dados/`. */
  tipo: 'textura' | 'material' | 'fonte'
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
