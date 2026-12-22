import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Entrada } from '@/components/comum/Campos'
import { Escolha, type OpcaoDaEscolha } from '@/components/comum/Escolha'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { TipoDeDano } from '@/lib/api/rolagens'
import { ATRIBUTOS, type Atributo, type ItemDoInventario, type QualityDoItem } from '../dados'
import { NOME_DA_CATEGORIA, TIPOS_DE_DANO } from '../equipamento'
import {
  adicionar,
  comprarItem,
  encomendarQuality,
  motivoParaNaoComprarItem,
  motivoParaNaoEncomendar,
} from '../inventario'
import {
  CUSTO_MAXIMO_DA_ENCOMENDA,
  NOME_DO_GRUPO,
  qualitiesPara,
  qualityDoCatalogo,
  quantosValores,
  resumoDaQuality,
  valoresDaOpcao,
  valoresEscolhidos,
  escolhaCompleta,
  type TipoComQuality,
} from '../qualidades'
import {
  ALTERACOES,
  BASES_DE_ARMA,
  BASES_DE_ARMADURA,
  BASES_DE_ESCUDO,
  baseDeArma,
  baseDeProtecao,
  calcularArma,
  calcularProtecao,
  EXEMPLOS,
  exemploDoLivro,
  itemDoExemplo,
  motivoDaAlteracao,
  NOME_DA_ALTERACAO,
  novoItemRaro,
  qualityEscolhida,
  textoDaQuality,
  type Alteracao,
  type ItemCalculado,
} from '../raros'
import { linhaDaQuality, NOME_DO_TIPO, resumoDoItem, sigla } from '../resumoDoItem'
import { useFu } from '../useFu'
import { nomeDoCodigo } from '../textos'

const PROPRIA = 'propria'

/** Quality própria vazia (nome, custo e efeito escritos à mão). */
const propriaVazia = (): QualityDoItem => ({
  catalog: null,
  name: '',
  cost: 0,
  option: '',
  notes: '',
})

/** Falta algo na Quality (a escolha dela, ou o nome e o efeito da própria)? */
function faltaNaQuality(q: QualityDoItem | null): string | null {
  if (!q) return null
  const c = qualityDoCatalogo(q.catalog)
  if (c) return escolhaCompleta(c, q.option) ? null : `Escolha ${c.nome}: falta a escolha.`
  if (!q.name.trim()) return 'Dê um nome à característica própria.'
  if (!q.notes.trim()) return 'Escreva o que a característica própria faz.'
  return null
}

/**
 * A Quality do item: uma da tabela do tipo (com a escolha que ela pede) ou própria. `maximo` corta as
 * caras (a encomenda só aceita até 1.000 zenit); `semPropria` tira a própria.
 */
export function EscolhaDaQuality({
  tipo,
  valor,
  aoMudar,
  nenhuma,
  maximo,
  semPropria,
}: {
  tipo: TipoComQuality
  valor: QualityDoItem | null
  aoMudar: (q: QualityDoItem | null) => void
  nenhuma?: string
  maximo?: number
  semPropria?: boolean
}) {
  const c = qualityDoCatalogo(valor?.catalog)
  const opcoes: OpcaoDaEscolha[] = [
    ...qualitiesPara(tipo).map((q) => ({
      valor: q.id,
      rotulo: q.nome,
      grupo: NOME_DO_GRUPO[q.grupo],
      detalhe: maximo != null && q.custo > maximo ? `acima de ${maximo} z` : `+${q.custo} z`,
      desligada: maximo != null && q.custo > maximo,
    })),
    ...(semPropria
      ? []
      : [{ valor: PROPRIA, rotulo: 'Característica própria (escrever)', grupo: 'Outras' }]),
  ]
  const escolhidos = c ? valoresEscolhidos(c, valor?.option ?? '') : []
  const mudarEscolha = (i: number, v: string) => {
    if (!valor || !c) return
    const lista = [...escolhidos]
    lista[i] = v
    aoMudar({ ...valor, option: lista.filter(Boolean).join(',') })
  }
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-muted-foreground">Característica</span>
      <Escolha
        rotulo="Característica"
        formato="lista"
        vazia={nenhuma}
        placeholder="Escolha a característica…"
        valor={valor ? (valor.catalog ?? PROPRIA) : ''}
        opcoes={opcoes}
        aoMudar={(v) => aoMudar(!v ? null : v === PROPRIA ? propriaVazia() : qualityEscolhida(v))}
      />
      {c?.opcao &&
        Array.from({ length: quantosValores(c.opcao) }, (_, i) => (
          <Escolha
            key={i}
            rotulo={`Escolha ${i + 1} de ${c.nome}`}
            formato="lista"
            compacta
            placeholder={quantosValores(c.opcao!) > 1 ? `Escolha ${i + 1}…` : 'Escolha…'}
            valor={escolhidos[i] ?? ''}
            opcoes={valoresDaOpcao(c.opcao!).map((o) => ({
              ...o,
              desligada: escolhidos.includes(o.valor) && escolhidos[i] !== o.valor,
            }))}
            aoMudar={(v) => mudarEscolha(i, v)}
          />
        ))}
      {c && <span className="fx-pq">{resumoDaQuality(c, valor?.option ?? '')}</span>}
      {valor && !c && (
        <div className="grid grid-cols-[1fr_120px] gap-2 max-sm:grid-cols-1">
          <Entrada
            aria-label="Nome da característica própria"
            placeholder="Nome da característica"
            maxLength={60}
            value={valor.name}
            onChange={(e) => aoMudar({ ...valor, name: e.target.value })}
          />
          <Entrada
            aria-label="Custo da característica própria"
            inputMode="numeric"
            placeholder="Custo (z)"
            value={valor.cost ? String(valor.cost) : ''}
            onChange={(e) =>
              aoMudar({
                ...valor,
                cost: Number(e.target.value.replace(/\D/g, '').slice(0, 7)) || 0,
              })
            }
          />
          <Entrada
            className="col-span-full"
            aria-label="O que a característica própria faz"
            placeholder="O que ela faz"
            maxLength={300}
            value={valor.notes}
            onChange={(e) => aoMudar({ ...valor, notes: e.target.value })}
          />
        </div>
      )}
    </div>
  )
}

type Origem = 'livro' | 'criar'

interface Criacao {
  tipo: TipoComQuality
  base: string
  tipoDeDano: TipoDeDano
  alteracao: Alteracao
  atributos: [Atributo, Atributo]
  quality: QualityDoItem | null
  nome: string
}

const TIPOS: TipoComQuality[] = ['weapon', 'armor', 'shield', 'accessory']

/** O item da criação (ou o que falta para ele). */
function itemDaCriacao(c: Criacao): { item: ItemDoInventario; conta: string[] } | string {
  let calculado: ItemCalculado | null
  let nomeDaBase = ''
  if (c.tipo === 'weapon') {
    const base = baseDeArma(c.base)
    if (!base) return 'Escolha a arma base.'
    nomeDaBase = base.nome
    calculado = calcularArma({ ...c, quality: c.quality })
    if (!calculado) return 'Essa mudança não vale para esta arma.'
  } else if (c.tipo === 'accessory') {
    if (!c.quality) return 'Escolha a característica do acessório: ela é o acessório.'
    calculado = calcularProtecao('accessory', { base: null, quality: c.quality })
  } else {
    const base = baseDeProtecao(c.base)
    if (!base) return `Escolha ${c.tipo === 'armor' ? 'a armadura' : 'o escudo'} base.`
    nomeDaBase = base.nome
    calculado = calcularProtecao(c.tipo, { base: c.base, quality: c.quality })
  }
  const falta = faltaNaQuality(c.quality)
  if (falta) return falta
  if (!calculado) return 'Escolha a base.'
  const nome = c.nome.trim() || nomeDaBase || c.quality?.name || NOME_DO_TIPO[c.tipo]
  const item = novoItemRaro(c.tipo, nome, calculado, {
    base: c.tipo === 'accessory' ? null : c.base,
    example: null,
    quality: c.quality,
  })
  return { item, conta: calculado.conta }
}

/**
 * Montar um Rare Item (livro, p. 266–287): pegar um exemplo do livro ou criar (arma: base, tipo de
 * dano, uma mudança e a Quality; armadura e escudo: base e Quality; acessório: só a Quality). O dono
 * compra (desconta o zenit) ou adiciona sem custo; o mestre dá ao jogador.
 */
export function JanelaDoItemRaro({
  comoMestre,
  soComprar,
  onFechar,
  aoEscolher,
}: {
  comoMestre: boolean
  soComprar: boolean
  onFechar: () => void
  /** Esboço de fabricação (passo 15): em vez de comprar ou adicionar, devolve o item montado. */
  aoEscolher?: (item: ItemDoInventario) => void
}) {
  const { dados, mudarDados, mudarComoMestre } = useFu()
  const [origem, setOrigem] = useState<Origem>('livro')
  const [exemplo, setExemplo] = useState('')
  const [c, setC] = useState<Criacao>({
    tipo: 'weapon',
    base: '',
    tipoDeDano: 'physical',
    alteracao: 'nenhuma',
    atributos: ['dex', 'dex'],
    quality: null,
    nome: '',
  })
  const mudar = (m: Partial<Criacao>) => setC((x) => ({ ...x, ...m }))

  const doLivro = exemploDoLivro(exemplo)
  const resultado =
    origem === 'livro'
      ? doLivro
        ? { item: itemDoExemplo(doLivro), conta: [] as string[] }
        : 'Escolha o item do livro.'
      : itemDaCriacao(c)
  const pronto = typeof resultado === 'string' ? null : resultado
  const motivoDaCompra = pronto ? motivoParaNaoComprarItem(dados, pronto.item) : null

  const confirmar = (como: 'comprar' | 'adicionar' | 'dar') => {
    if (!pronto) return
    if (como === 'dar') mudarComoMestre((d) => adicionar(d, pronto.item))
    else if (como === 'adicionar') mudarDados((d) => adicionar(d, pronto.item))
    else
      mudarDados((d) =>
        motivoParaNaoComprarItem(d, pronto.item) ? {} : comprarItem(d, pronto.item),
      )
    onFechar()
  }

  const base = c.tipo === 'weapon' ? baseDeArma(c.base) : null
  const bases =
    c.tipo === 'weapon' ? BASES_DE_ARMA : c.tipo === 'armor' ? BASES_DE_ARMADURA : BASES_DE_ESCUDO

  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-raro-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          {aoEscolher ? 'Esboço do item raro' : comoMestre ? 'Dar um item raro' : 'Item raro'}
        </h2>
        <Escolha
          rotulo="De onde vem o item"
          formato="botoes"
          valor={origem}
          opcoes={[
            { valor: 'livro', rotulo: 'Do livro' },
            { valor: 'criar', rotulo: 'Criar' },
          ]}
          aoMudar={(v) => v && setOrigem(v as Origem)}
        />

        {origem === 'livro' ? (
          <div className="flex flex-col gap-1.5">
            <span className="text-muted-foreground">Item do livro (p. 270–287)</span>
            <Escolha
              rotulo="Item do livro"
              formato="lista"
              placeholder="Escolha o item…"
              valor={exemplo}
              opcoes={EXEMPLOS.map((e) => ({
                valor: e.id,
                rotulo: e.nome,
                grupo: e.grupo,
                detalhe: `${e.custo} z`,
              }))}
              aoMudar={setExemplo}
            />
          </div>
        ) : (
          <>
            <Escolha
              rotulo="Tipo do item"
              formato="botoes"
              valor={c.tipo}
              opcoes={TIPOS.map((t) => ({ valor: t, rotulo: NOME_DO_TIPO[t] }))}
              aoMudar={(v) =>
                v &&
                mudar({ tipo: v as TipoComQuality, base: '', alteracao: 'nenhuma', quality: null })
              }
            />
            {c.tipo !== 'accessory' && (
              <div className="flex flex-col gap-1.5">
                <span className="text-muted-foreground">Item base</span>
                <Escolha
                  rotulo="Item base"
                  formato="lista"
                  placeholder="Escolha a base…"
                  valor={c.base}
                  opcoes={bases.map((b) => ({
                    valor: b.id,
                    rotulo: b.nome,
                    grupo: b.tipo === 'weapon' ? NOME_DA_CATEGORIA[b.categoria] : undefined,
                    detalhe: `${b.custo} z`,
                  }))}
                  aoMudar={(v) => {
                    const nova = baseDeArma(v)
                    mudar({
                      base: v,
                      alteracao:
                        nova && motivoDaAlteracao(nova, c.alteracao) ? 'nenhuma' : c.alteracao,
                      atributos: nova ? [...nova.precisao] : c.atributos,
                    })
                  }}
                />
              </div>
            )}
            {c.tipo === 'weapon' && (
              <>
                <div className="flex flex-col gap-1.5">
                  <span className="text-muted-foreground">
                    Tipo de dano (diferente de físico: +100 z)
                  </span>
                  <Escolha
                    rotulo="Tipo de dano"
                    formato="lista"
                    valor={c.tipoDeDano}
                    opcoes={TIPOS_DE_DANO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
                    aoMudar={(v) => v && mudar({ tipoDeDano: v as TipoDeDano })}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-muted-foreground">Uma mudança (opcional)</span>
                  <Escolha
                    rotulo="Mudança da arma"
                    formato="lista"
                    valor={c.alteracao}
                    opcoes={ALTERACOES.map((a) => {
                      const motivo = base && a !== 'nenhuma' ? motivoDaAlteracao(base, a) : null
                      return {
                        valor: a,
                        rotulo: NOME_DA_ALTERACAO[a],
                        desligada: !!motivo,
                        detalhe: motivo ?? undefined,
                      }
                    })}
                    aoMudar={(v) => v && mudar({ alteracao: v as Alteracao })}
                  />
                  {c.alteracao === 'atributos' &&
                    ([0, 1] as const).map((i) => (
                      <Escolha
                        key={i}
                        rotulo={`Atributo ${i + 1} da Precisão`}
                        formato="botoes"
                        compacta
                        valor={c.atributos[i]}
                        opcoes={ATRIBUTOS.map((a) => ({ valor: a, rotulo: sigla(a) }))}
                        aoMudar={(v) => {
                          if (!v) return
                          const atributos: [Atributo, Atributo] = [...c.atributos]
                          atributos[i] = v as Atributo
                          mudar({ atributos })
                        }}
                      />
                    ))}
                </div>
              </>
            )}
            <EscolhaDaQuality
              tipo={c.tipo}
              valor={c.quality}
              nenhuma={c.tipo === 'accessory' ? undefined : 'Sem característica'}
              aoMudar={(quality) => mudar({ quality })}
            />
            <label className="flex flex-col gap-1.5">
              <span className="text-muted-foreground">Nome do item (opcional)</span>
              <Entrada
                value={c.nome}
                maxLength={80}
                placeholder="Ex.: Lâmina do Juramento"
                onChange={(e) => mudar({ nome: e.target.value })}
              />
            </label>
          </>
        )}

        <div className="flex flex-col gap-1" role="status">
          {pronto ? (
            <>
              <b>
                {pronto.item.name} · <span className="num">{pronto.item.cost}</span> zênites
              </b>
              {resumoDoItem(pronto.item) && (
                <span className="fx-pq">{resumoDoItem(pronto.item)}</span>
              )}
              {linhaDaQuality(pronto.item) && (
                <span className="fx-pq">{linhaDaQuality(pronto.item)}</span>
              )}
              {pronto.conta.length > 0 && (
                <span className="fx-pq">Custo: {pronto.conta.join(' · ')}</span>
              )}
            </>
          ) : (
            <span className="text-muted-foreground">{resultado as string}</span>
          )}
        </div>

        <div className="mt-2 flex flex-wrap justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" onClick={onFechar}>
            CANCELAR
          </Button>
          {aoEscolher ? (
            <Button
              type="button"
              disabled={!pronto}
              onClick={() => pronto && aoEscolher(pronto.item)}
            >
              USAR COMO ESBOÇO
            </Button>
          ) : comoMestre ? (
            <Button type="button" disabled={!pronto} onClick={() => confirmar('dar')}>
              DAR AO JOGADOR
            </Button>
          ) : (
            <>
              {!soComprar && (
                <Button type="button" disabled={!pronto} onClick={() => confirmar('adicionar')}>
                  ADICIONAR SEM CUSTO
                </Button>
              )}
              <Button
                type="button"
                disabled={!pronto || !!motivoDaCompra}
                title={motivoDaCompra ?? undefined}
                onClick={() => confirmar('comprar')}
              >
                COMPRAR{pronto ? ` (−${pronto.item.cost} z)` : ''}
              </Button>
            </>
          )}
        </div>
        {!aoEscolher && !comoMestre && pronto && motivoDaCompra && (
          <span className="fx-pq text-right">Comprar: {motivoDaCompra}.</span>
        )}
      </div>
    </AreaDeRolagem>
  )
}

/**
 * O botão que abre a janela do Rare Item (do dono, ou do mestre na ficha do jogador). `soComprar`:
 * sem o "Adicionar sem custo" (o equipamento inicial do assistente de criação).
 */
export function BotaoItemRaro({
  comoMestre = false,
  soComprar = false,
}: {
  comoMestre?: boolean
  soComprar?: boolean
}) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className="fu-botao" onClick={() => setAberto(true)}>
        {comoMestre ? 'Dar item raro…' : 'Item raro…'}
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="fu-raro-t"
        className="max-w-[600px]"
      >
        {aberto && (
          <JanelaDoItemRaro
            comoMestre={comoMestre}
            soComprar={soComprar}
            onFechar={() => setAberto(false)}
          />
        )}
      </Modal>
    </>
  )
}

// ---------------------------------------------------------------- encomendar Quality (p. 267)

/**
 * Pagar um artesão para pôr (ou trocar) a Quality de uma arma, armadura ou escudo: da lista padrão
 * do tipo, de até 1.000 zenit, pagando o custo dela.
 */
function JanelaDeEncomenda({ item, onFechar }: { item: ItemDoInventario; onFechar: () => void }) {
  const { dados, mudarDados } = useFu()
  const [quality, setQuality] = useState<QualityDoItem | null>(null)
  const tipo = item.kind as 'weapon' | 'armor' | 'shield'
  const falta = !quality ? 'Escolha a característica.' : faltaNaQuality(quality)
  const motivo = quality && !falta ? motivoParaNaoEncomendar(dados, item, quality) : null
  const atual = item.rare?.quality

  const confirmar = () => {
    if (!quality || falta || motivo) return
    mudarDados((d) => encomendarQuality(d, item.id, quality))
    onFechar()
  }

  return (
    <AreaDeRolagem>
      <div className="flex flex-col gap-3.5 p-7 max-lg:p-5">
        <h2 id="fu-encomenda-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
          Encomendar característica
        </h2>
        <p className="m-0 text-muted-foreground">
          Um artesão põe uma característica da lista padrão (até {CUSTO_MAXIMO_DA_ENCOMENDA}{' '}
          zênites) em <b>{item.name || NOME_DO_TIPO[item.kind]}</b>, por cerca de um dia de
          trabalho. Você paga o custo da característica.
          {atual && ` A característica atual (${atual.name || textoDaQuality(atual)}) sai.`}
        </p>
        <EscolhaDaQuality
          tipo={tipo}
          valor={quality}
          aoMudar={setQuality}
          maximo={CUSTO_MAXIMO_DA_ENCOMENDA}
          semPropria
        />
        <p className="m-0" role="status">
          {falta || motivo ? (
            <span className="text-muted-foreground">{falta ?? `Não dá: ${motivo}.`}</span>
          ) : (
            <>
              Custa <b className="num">{quality!.cost}</b> zênites (você tem{' '}
              <span className="num">{dados.inventory.zenit}</span>).
            </>
          )}
        </p>
        <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
          <Button type="button" onClick={onFechar}>
            CANCELAR
          </Button>
          <Button type="button" disabled={!!falta || !!motivo} onClick={confirmar}>
            ENCOMENDAR
          </Button>
        </div>
      </div>
    </AreaDeRolagem>
  )
}

export function BotaoEncomendar({ item }: { item: ItemDoInventario }) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <button type="button" className="bj-link fu-item-editar" onClick={() => setAberto(true)}>
        {item.rare?.quality
          ? 'Trocar a característica (artesão)'
          : 'Encomendar característica (artesão)'}
      </button>
      <Modal
        aberto={aberto}
        onFechar={() => setAberto(false)}
        rotuloId="fu-encomenda-t"
        className="max-w-[560px]"
      >
        {aberto && <JanelaDeEncomenda item={item} onFechar={() => setAberto(false)} />}
      </Modal>
    </>
  )
}
