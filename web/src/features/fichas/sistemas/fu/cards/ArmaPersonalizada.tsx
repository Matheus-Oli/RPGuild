import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { TipoDeDano } from '@/lib/api/rolagens'
import {
  ARMAS_DE_EXEMPLO,
  CUSTO_BASE,
  custoDaArma,
  itensDoExemplo,
  montarArma,
  numerosDaForma,
  PERSONALIZACOES,
  PERSONALIZACOES_POR_ARMA,
  PRECISOES,
  problemaDaForma,
  type EspecDaForma,
} from '../atlas/armasPersonalizadas'
import type { ItemDoInventario } from '../dados'
import { CATEGORIAS_DE_ARMA, NOME_DA_CATEGORIA, TIPOS_DE_DANO } from '../equipamento'
import { equipar, espacoDoItem, motivoParaNaoComprarItem } from '../inventario'
import { resumoDoItem } from '../resumoDoItem'
import { useFu } from '../useFu'
import { custoEmZenit } from '../natural/comercio'
import { nomeDoCodigo } from '../textos'

const FORMA_VAZIA: EspecDaForma = {
  categoria: 'sword',
  distancia: false,
  precisao: ['dex', 'mig'],
  personalizacoes: [],
}

/** O editor de uma forma da arma: categoria, alcance, precisão e as personalizações. */
function EditorDaForma({
  forma,
  mudar,
  titulo,
  obrigaShifting,
}: {
  forma: EspecDaForma
  mudar: (m: Partial<EspecDaForma>) => void
  titulo?: string
  obrigaShifting?: boolean
}) {
  const alterna = (id: string) => {
    const tem = forma.personalizacoes.includes(id)
    mudar({
      personalizacoes: tem
        ? forma.personalizacoes.filter((x) => x !== id)
        : [...forma.personalizacoes, id],
    })
  }
  const usadas = forma.personalizacoes.reduce(
    (s, id) => s + (PERSONALIZACOES.find((p) => p.id === id)?.vale ?? 0),
    0,
  )
  const n = numerosDaForma(forma)
  const problema = problemaDaForma(forma)
  return (
    <div className="flex flex-col gap-2.5">
      {titulo && <b>{titulo}</b>}
      <div className="grid grid-cols-2 gap-2 max-sm:grid-cols-1">
        <Escolha
          rotulo="Categoria da arma"
          formato="lista"
          valor={forma.categoria}
          opcoes={CATEGORIAS_DE_ARMA.map((c) => ({ valor: c, rotulo: NOME_DA_CATEGORIA[c] }))}
          aoMudar={(v) => v && mudar({ categoria: v as EspecDaForma['categoria'] })}
        />
        <Escolha
          rotulo="Alcance"
          formato="botoes"
          valor={forma.distancia ? 'ranged' : 'melee'}
          opcoes={[
            { valor: 'melee', rotulo: 'Corpo a corpo' },
            { valor: 'ranged', rotulo: 'À distância' },
          ]}
          aoMudar={(v) => v && mudar({ distancia: v === 'ranged' })}
        />
      </div>
      <Escolha
        rotulo="Atributos do teste de Precisão"
        formato="botoes"
        valor={PRECISOES.find((p) => p.atributos[1] === forma.precisao[1])?.valor ?? 'dex-mig'}
        opcoes={PRECISOES.map((p) => ({ valor: p.valor, rotulo: p.rotulo }))}
        aoMudar={(v) => {
          const p = PRECISOES.find((x) => x.valor === v)
          if (p) mudar({ precisao: p.atributos })
        }}
      />
      <span className="text-muted-foreground">
        Personalizações ({usadas}/{PERSONALIZACOES_POR_ARMA}; ✦ = torna a arma marcial)
      </span>
      <div className="flex flex-col gap-1">
        {PERSONALIZACOES.map((p) => (
          <label key={p.id} className="flex items-start gap-2">
            <input
              type="checkbox"
              checked={forma.personalizacoes.includes(p.id)}
              disabled={!!obrigaShifting && p.id === 'shifting'}
              onChange={() => alterna(p.id)}
            />
            <span>
              <b>
                {p.nome}
                {p.marcial ? ' ✦' : ''}
                {p.vale > 1 ? ` (conta ${p.vale})` : ''}
              </b>{' '}
              <span className="text-muted-foreground">{p.resumo}</span>
            </span>
          </label>
        ))}
      </div>
      {forma.personalizacoes.includes('elemental') && (
        <Escolha
          rotulo="Tipo de dano da Elemental"
          formato="lista"
          placeholder="Tipo de dano…"
          valor={forma.elemento ?? ''}
          opcoes={TIPOS_DE_DANO.filter((t) => t !== 'physical').map((t) => ({
            valor: t,
            rotulo: nomeDoCodigo(t),
          }))}
          aoMudar={(v) => mudar({ elemento: (v || undefined) as TipoDeDano | undefined })}
        />
      )}
      <p className="m-0 text-muted-foreground" role="status">
        {problema ?? (
          <>
            Precisão {nomeDoCodigo(forma.precisao[0])} + {nomeDoCodigo(forma.precisao[1])}
            {n.bonusDePrecisao ? ` +${n.bonusDePrecisao}` : ''} · RA + {n.dano}{' '}
            {nomeDoCodigo(n.tipo)} · duas mãos
            {n.marcial ? ' · marcial' : ''}
            {n.defesa ? ` · +${n.defesa} Defesa` : ''}
            {n.defesaMagica ? ` · +${n.defesaMagica} Defesa Mágica` : ''}
          </>
        )}
      </p>
    </div>
  )
}

export function Janela({
  onFechar,
  aoEscolher,
}: {
  onFechar: () => void
  /** Esboço de fabricação (passo 15): em vez de comprar ou adicionar, devolve os itens montados. */
  aoEscolher?: (itens: ItemDoInventario[]) => void
}) {
  const { dados, mudarDados } = useFu()
  const [nome, setNome] = useState('')
  const [formas, setFormas] = useState<EspecDaForma[]>([FORMA_VAZIA, FORMA_VAZIA])
  const mudarForma = (i: number, m: Partial<EspecDaForma>) =>
    setFormas((fs) => fs.map((f, j) => (j === i ? { ...f, ...m } : f)))
  const mutavel = formas[0].personalizacoes.includes('shifting')
  const usadas = mutavel ? formas : [formas[0]]
  const falta = !nome.trim()
    ? 'Dê um nome à arma.'
    : (usadas.map((f) => problemaDaForma(f)).find(Boolean) ??
      (mutavel && !formas[1].personalizacoes.includes('shifting')
        ? 'A segunda forma também tem a personalização Mutável.'
        : null))
  const custo = custoDaArma(usadas)
  const itens = falta ? [] : montarArma(nome.trim(), usadas)
  const motivo = itens[0] ? motivoParaNaoComprarItem(dados, itens[0]) : null

  const confirmar = (comprar: boolean) => {
    if (falta || !itens.length || (comprar && motivo)) return
    mudarDados((d) => ({
      inventory: {
        zenit: comprar ? d.inventory.zenit - custoEmZenit(d, itens[0].cost) : d.inventory.zenit,
        items: [...d.inventory.items, ...itens],
      },
    }))
    onFechar()
  }

  const exemplos = ARMAS_DE_EXEMPLO
  const addExemplo = (id: string, comprar: boolean) => {
    const a = exemplos.find((x) => x.id === id)
    if (!a) return
    const novos = itensDoExemplo(a)
    if (comprar && motivoParaNaoComprarItem(dados, novos[0])) return
    mudarDados((d) => ({
      inventory: {
        zenit: comprar ? d.inventory.zenit - custoEmZenit(d, novos[0].cost) : d.inventory.zenit,
        items: [...d.inventory.items, ...novos],
      },
    }))
    onFechar()
  }
  const [exemplo, setExemplo] = useState('')
  const ex = exemplos.find((x) => x.id === exemplo)

  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-arma-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Arma personalizada
        </h2>
        <p className="m-0 text-muted-foreground">
          Atlas High Fantasy, p. 106 (exemplos do Natural Fantasy, p. 114). Começa com {CUSTO_BASE}{' '}
          zênites, de duas mãos, sem ser marcial, Precisão DES + AST ou DES + VIG e dano RA + 5
          físico, e recebe {PERSONALIZACOES_POR_ARMA} personalizações. Mutável custa +100 z e dá uma
          segunda forma.
        </p>
        <details>
          <summary className="cursor-pointer">Exemplos do livro</summary>
          <div className="mt-2 flex flex-col gap-2">
            <Escolha
              rotulo="Arma de exemplo"
              formato="lista"
              placeholder="Escolha um exemplo…"
              valor={exemplo}
              opcoes={exemplos.map((a) => ({
                valor: a.id,
                rotulo: a.nome,
                grupo: a.familia,
                detalhe: `${a.rara ? 'rara · ' : ''}${a.custo} z`,
              }))}
              aoMudar={setExemplo}
            />
            {ex && (
              <>
                <ul className="m-0 pl-5">
                  {itensDoExemplo(ex).map((i) => (
                    <li key={i.id}>
                      <b>{i.name}</b>: {resumoDoItem(i)}. {i.notes}
                    </li>
                  ))}
                </ul>
                <div className="flex gap-2">
                  {aoEscolher ? (
                    <Button type="button" onClick={() => aoEscolher(itensDoExemplo(ex))}>
                      Usar como esboço ({ex.custo} z)
                    </Button>
                  ) : (
                    <>
                      <Button
                        type="button"
                        disabled={!!motivoParaNaoComprarItem(dados, itensDoExemplo(ex)[0])}
                        onClick={() => addExemplo(ex.id, true)}
                      >
                        Comprar ({ex.custo} z)
                      </Button>
                      <Button type="button" onClick={() => addExemplo(ex.id, false)}>
                        Adicionar sem custo
                      </Button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </details>
        <Entrada
          aria-label="Nome da arma"
          placeholder="Nome da arma"
          maxLength={60}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <EditorDaForma
          forma={formas[0]}
          mudar={(m) => mudarForma(0, m)}
          titulo={mutavel ? 'Forma I' : undefined}
        />
        {mutavel && (
          <EditorDaForma
            forma={{
              ...formas[1],
              personalizacoes: formas[1].personalizacoes.includes('shifting')
                ? formas[1].personalizacoes
                : [...formas[1].personalizacoes, 'shifting'],
            }}
            mudar={(m) => mudarForma(1, m)}
            titulo="Forma II (sem custo)"
            obrigaShifting
          />
        )}
        <p className="m-0" role="status">
          {falta ? (
            <span className="text-muted-foreground">{falta}</span>
          ) : (
            <>
              Custa <b className="num">{custo}</b> zênites (você tem{' '}
              <b className="num">{dados.inventory.zenit}</b>).
              {motivo ? ` Para comprar: ${motivo}.` : ''}
            </>
          )}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={onFechar}>
            Cancelar
          </Button>
          {aoEscolher ? (
            <Button type="button" disabled={!!falta} onClick={() => aoEscolher(itens)}>
              Usar como esboço
            </Button>
          ) : (
            <>
              <Button type="button" disabled={!!falta || !!motivo} onClick={() => confirmar(true)}>
                Comprar
              </Button>
              <Button type="button" disabled={!!falta} onClick={() => confirmar(false)}>
                Adicionar sem custo
              </Button>
            </>
          )}
        </div>
      </div>
    </AreaDeRolagem>
  )
}

/** O botão "Arma personalizada…" do Equipamento (só com a regra da mesa ligada). */
export function BotaoArmaPersonalizada() {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className="fu-botao" onClick={() => setAberto(true)}>
        Arma personalizada…
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="fu-arma-t"
        className="max-w-[640px]"
      >
        {aberto && <Janela onFechar={() => setAberto(false)} />}
      </Modal>
    </>
  )
}

/** "Trocar de forma" de uma arma Shifting equipada: põe a outra forma no mesmo espaço (grátis). */
export function TrocarDeForma({ item }: { item: ItemDoInventario }) {
  const { dados, mudarDados } = useFu()
  const par = item.custom?.pair
  const espaco = espacoDoItem(dados, item.id)
  if (!par || !espaco || !dados.inventory.items.some((i) => i.id === par)) return null
  return (
    <button
      type="button"
      className="fu-botao"
      title="Em conflito: só no seu turno, antes ou depois da ação, uma vez por turno."
      onClick={() => mudarDados((d) => equipar(d, espaco, par))}
    >
      Trocar de forma
    </button>
  )
}
