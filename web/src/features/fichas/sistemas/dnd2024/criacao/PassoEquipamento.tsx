import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { Pilulas } from '../../../componentes/campos'
import { useRegistrosDoTipo, type Obter } from './catalogo'
import { Bloco } from './componentes'
import {
  chaveDoItem,
  opcoesDeEquipamento,
  somarMoedas,
  textoDasMoedas,
  type OpcaoDeEquipamento,
} from './montar'
import type { PropsDoPasso } from './passos'

/** "A: itens + 15 PO" / "B: 75 PO". */
const rotuloDaOpcao = (o: OpcaoDeEquipamento) =>
  `${o.option}: ${o.items.length ? 'itens + ' : ''}${o.coins ? textoDasMoedas({ [o.coins.coin]: o.coins.amount }) : 'sem moedas'}`

/**
 * Passo 5: o equipamento inicial da classe e o do antecedente, escolhidos separadamente (A: itens
 * e moedas; B: só moedas). Armadura, escudo e armas entram equipados; o resto vai para a mochila.
 */
export function PassoEquipamento(p: PropsDoPasso) {
  const { estado, mudar, regs } = p
  const daClasse = opcoesDeEquipamento(regs.classe)
  const doAntecedente = opcoesDeEquipamento(regs.antecedente)
  const escolhidaDaClasse = daClasse.find((o) => o.option === estado.equipamentoDaClasse)
  const escolhidaDoAntecedente = doAntecedente.find(
    (o) => o.option === estado.equipamentoDoAntecedente,
  )
  const total = somarMoedas([escolhidaDaClasse?.coins, escolhidaDoAntecedente?.coins])

  return (
    <>
      {regs.classe && (
        <Bloco titulo={`Da classe: ${regs.classe.name}`}>
          <Pilulas
            rotulo="Opção da classe"
            valor={estado.equipamentoDaClasse}
            aoMudar={(equipamentoDaClasse) => mudar({ equipamentoDaClasse })}
            opcoes={daClasse.map((o) => ({ id: o.option, rotulo: rotuloDaOpcao(o) }))}
          />
          <ItensDaOpcao
            p={p}
            opcao={escolhidaDaClasse}
            dono="class"
            prefixo={`class:${regs.classe.slug}`}
          />
        </Bloco>
      )}
      {regs.antecedente && (
        <Bloco titulo={`Do antecedente: ${regs.antecedente.name}`}>
          <Pilulas
            rotulo="Opção do antecedente"
            valor={estado.equipamentoDoAntecedente}
            aoMudar={(equipamentoDoAntecedente) => mudar({ equipamentoDoAntecedente })}
            opcoes={doAntecedente.map((o) => ({ id: o.option, rotulo: rotuloDaOpcao(o) }))}
          />
          <ItensDaOpcao
            p={p}
            opcao={escolhidaDoAntecedente}
            dono="background"
            prefixo={`background:${regs.antecedente.slug}`}
          />
        </Bloco>
      )}
      <Bloco titulo="Moedas">
        <p>
          <b>{textoDasMoedas(total)}</b> <span className="fx-pq">(a soma das duas escolhas)</span>
        </p>
        {regs.classe?.data.spellcasting?.preparation === 'spellbook' &&
          !escolhidaDaClasse?.items.some((i) => 'slug' in i && i.slug === 'grimorio') && (
            <p className="cr-nota">
              O grimório entra no inventário mesmo assim: é nele que ficam as suas magias.
            </p>
          )}
      </Bloco>
    </>
  )
}

function ItensDaOpcao({
  p,
  opcao,
  dono,
  prefixo,
}: {
  p: PropsDoPasso
  opcao: OpcaoDeEquipamento | undefined
  dono: 'class' | 'background'
  prefixo: string
}) {
  const { estado, regs } = p
  if (!opcao?.items.length) return <p className="fx-pq">Só as moedas.</p>
  return (
    <ul className="cr-itens">
      {opcao.items.map((item, i) => {
        if ('slug' in item)
          return (
            <li key={i}>
              <NomeDoItem obter={regs.obter} slug={item.slug} qty={item.qty} nota={item.note} />
            </li>
          )
        if ('choiceRef' in item) {
          const slug = estado.escolhas[`${prefixo}:${item.choiceRef}`]?.[0]
          return (
            <li key={i}>
              {slug ? (
                <NomeDoItem obter={regs.obter} slug={slug} qty={item.qty} />
              ) : (
                <span className="fx-pq">A ferramenta que você escolheu</span>
              )}
            </li>
          )
        }
        return (
          <li key={i}>
            <ItemAEscolha p={p} chave={chaveDoItem(dono, i)} de={item.choiceOf} qty={item.qty} />
          </li>
        )
      })}
    </ul>
  )
}

function NomeDoItem({
  obter,
  slug,
  qty,
  nota,
}: {
  obter: Obter
  slug: string
  qty: number
  nota?: string
}) {
  const r = obter('equipment', slug)
  const pacote =
    r?.data.kind === 'pack' ? (r.data.contents as { slug: string; qty: number }[]) : null
  return (
    <>
      {qty > 1 && `${qty} × `}
      <b>{r?.name ?? slug}</b>
      {nota && <span className="fx-pq"> ({nota})</span>}
      {r && ['weapon', 'armor', 'shield'].includes(r.data.kind) && (
        <span className="cr-selo">equipado</span>
      )}
      {pacote && (
        <span className="fx-pq">
          {' '}
          —{' '}
          {pacote
            .map(
              (x) => `${x.qty > 1 ? `${x.qty} ` : ''}${obter('equipment', x.slug)?.name ?? x.slug}`,
            )
            .join(', ')}
        </span>
      )}
    </>
  )
}

/** Item "um à escolha" (Símbolo Sagrado, instrumento musical). */
function ItemAEscolha({
  p,
  chave,
  de,
  qty,
}: {
  p: PropsDoPasso
  chave: string
  de: string[] | { filter: Record<string, unknown> }
  qty: number
}) {
  const filtro = Array.isArray(de) ? null : de.filter
  const lista = useRegistrosDoTipo(
    'equipment',
    { kind: String(filtro?.kind ?? 'tool') },
    { habilitado: !!filtro },
  )
  const opcoes: RegistroDoConteudo<'equipment'>[] = filtro
    ? (lista.registros ?? []).filter((r) =>
        Object.entries(filtro).every(
          ([k, v]) =>
            k === 'type' ||
            ([] as unknown[]).concat(v).includes((r.data as Record<string, unknown>)[k]),
        ),
      )
    : (de as string[]).flatMap((slug) => p.regs.obter('equipment', slug) ?? [])
  const atual = p.estado.itensEscolhidos[chave] ?? ''
  return (
    <label className="cr-item-escolha">
      <span>{qty > 1 && `${qty} × `}Um à escolha:</span>
      <select
        className="cr-sel"
        value={atual}
        aria-invalid={!atual}
        onChange={(e) =>
          p.mudar({ itensEscolhidos: { ...p.estado.itensEscolhidos, [chave]: e.target.value } })
        }
      >
        <option value="">Escolha…</option>
        {opcoes.map((r) => (
          <option key={r.slug} value={r.slug}>
            {r.name}
          </option>
        ))}
      </select>
    </label>
  )
}
