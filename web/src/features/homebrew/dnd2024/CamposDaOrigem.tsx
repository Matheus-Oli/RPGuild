import { Plus, X } from 'lucide-react'
import { useState } from 'react'
import { AreaDeTexto, Entrada } from '@/components/comum/Campos'
import { Escolha } from '@/components/comum/Escolha'
import { ModalDoCatalogo } from '@/features/fichas/sistemas/dnd2024/catalogo/ModalDoCatalogo'
import { useRegistrosDoTipo } from '@/features/fichas/sistemas/dnd2024/criacao/catalogo'
import { PERICIAS, TAMANHOS } from '@/features/fichas/sistemas/dnd2024/dados'
import { esquemaDoTalento, proprioDaCriacao } from '@/features/fichas/sistemas/dnd2024/homebrew'
import { NOME_DA_PERICIA, NOME_DO_TAMANHO } from '@/features/fichas/sistemas/dnd2024/textos'
import type { Criacao } from '@/lib/api/homebrew'
import { CampoDeLinha, CampoLongo, Linha, Marcar, Rotulado, SimOuNao } from '../campos'
import type { PropsDosCampos } from '../tipos'
import { OPCOES_DE_ATRIBUTO, OPCOES_DE_DANO } from './opcoes'
import type { FormDaEspecie, FormDoAntecedente } from './formularios'

const MAXIMO_DE_TRACOS = 12
const MAXIMO_DE_ITENS = 12

export function CamposDaEspecie(p: PropsDosCampos<FormDaEspecie>) {
  const { f, mudar, erros } = p
  const mudarTraco = (i: number, r: Partial<FormDaEspecie['traits'][number]>) =>
    mudar({ traits: f.traits.map((t, j) => (j === i ? { ...t, ...r } : t)) })
  return (
    <>
      <Rotulado
        titulo="Tamanho"
        dica="Com mais de um marcado, o jogador escolhe."
        erro={erros.sizes}
      >
        <Marcar
          rotulo="Tamanho"
          opcoes={TAMANHOS.slice(0, 4).map((t) => ({ valor: t, rotulo: NOME_DO_TAMANHO[t] }))}
          valores={f.sizes}
          aoMudar={(sizes) => mudar({ sizes })}
        />
      </Rotulado>
      <Linha>
        <CampoDeLinha
          p={p}
          campo="speed"
          rotulo="Deslocamento (m)"
          exemplo="Ex.: 9"
          maximo={5}
          teclado="decimal"
        />
        <CampoDeLinha
          p={p}
          campo="darkvision"
          rotulo="Visão no escuro (m)"
          exemplo="Ex.: 18"
          maximo={5}
          teclado="decimal"
          mensagem="Vazio: não tem."
        />
      </Linha>
      <Rotulado titulo="Resistência a dano" dica="Nenhuma marcada: não tem.">
        <Marcar
          rotulo="Resistência a dano"
          opcoes={OPCOES_DE_DANO}
          valores={f.resistances}
          aoMudar={(resistances) => mudar({ resistances })}
        />
      </Rotulado>
      <SimOuNao
        titulo="Ganha 1 PV a mais por nível"
        valor={f.extraHp}
        aoMudar={(extraHp) => mudar({ extraHp })}
      />
      <Rotulado
        titulo={`Traços (${f.traits.length})`}
        dica="O que está acima já vira traço e entra nas contas da ficha. Estes são só texto."
        erro={erros.traits}
      >
        <ol className="hb-vagas">
          {f.traits.map((t, i) => (
            <li key={i} className="hb-vaga">
              <span className="hb-vaga-topo">
                <Entrada
                  aria-label={`Nome do traço ${i + 1}`}
                  value={t.name}
                  maxLength={60}
                  placeholder="Ex.: Passo Leve"
                  onChange={(e) => mudarTraco(i, { name: e.target.value })}
                />
                <button
                  type="button"
                  className="fx-mais"
                  aria-label={`Tirar o traço ${i + 1}`}
                  onClick={() => mudar({ traits: f.traits.filter((_, j) => j !== i) })}
                >
                  <X aria-hidden="true" size={16} strokeWidth={2} />
                </button>
              </span>
              <AreaDeTexto
                aria-label={`O que o traço ${i + 1} faz`}
                value={t.text}
                maxLength={1000}
                placeholder="O que ele faz."
                onChange={(e) => mudarTraco(i, { text: e.target.value })}
              />
            </li>
          ))}
        </ol>
        {f.traits.length < MAXIMO_DE_TRACOS && (
          <button
            type="button"
            className="bj-link inline-flex items-center gap-1 self-start"
            onClick={() => mudar({ traits: [...f.traits, { name: '', text: '' }] })}
          >
            <Plus aria-hidden="true" size={15} strokeWidth={2} /> Adicionar traço
          </button>
        )}
      </Rotulado>
      <CampoLongo
        p={p}
        campo="description"
        rotulo="Sobre a espécie"
        exemplo="De onde vem e como é."
        maximo={4000}
      />
    </>
  )
}

/** Os talentos de origem: os do catálogo e os do mestre. */
function useTalentosDeOrigem(criacoes: Criacao[], f: FormDoAntecedente) {
  const { registros } = useRegistrosDoTipo('feat', DE_ORIGEM)
  const proprios = criacoes.flatMap((c) => {
    const r = proprioDaCriacao(c)
    return r?.type === 'feat' && esquemaDoTalento.parse(r.data).category === 'origin' ? [r] : []
  })
  const opcoes = [
    ...proprios.map((r) => ({ valor: r.slug, rotulo: r.name, grupo: 'Criados por você' })),
    ...(registros ?? []).map((r) => ({ valor: r.slug, rotulo: r.name, grupo: 'Do livro' })),
  ]
  // Editado ou apagado depois: o antecedente continua com a cópia dele.
  if (f.ownFeat && !opcoes.some((o) => o.valor === f.feat))
    opcoes.unshift({ valor: f.feat, rotulo: f.ownFeat.name, grupo: 'Já escolhido' })
  return opcoes
}

const DE_ORIGEM = { category: 'origin' }
const FERRAMENTAS = { kind: 'tool' }

export function CamposDoAntecedente(p: PropsDosCampos<FormDoAntecedente>) {
  const { f, mudar, erros, criacoes } = p
  const [catalogo, setCatalogo] = useState(false)
  const talentos = useTalentosDeOrigem(criacoes, f)
  const { registros: ferramentas } = useRegistrosDoTipo('equipment', FERRAMENTAS)
  return (
    <>
      <Rotulado
        titulo="Atributos (3)"
        dica="O jogador distribui +2 e +1, ou +1 nos três."
        erro={erros.abilities}
      >
        <Marcar
          rotulo="Atributos"
          opcoes={OPCOES_DE_ATRIBUTO}
          valores={f.abilities}
          maximo={3}
          aoMudar={(abilities) => mudar({ abilities })}
        />
      </Rotulado>
      <Rotulado titulo="Talento de origem" erro={erros.feat}>
        <Escolha
          rotulo="Talento de origem"
          formato="lista"
          placeholder="Escolha…"
          valor={f.feat}
          invalida={!!erros.feat}
          opcoes={talentos}
          aoMudar={(feat) => mudar({ feat, ownFeat: null })}
        />
      </Rotulado>
      <Rotulado titulo="Perícias (2)" erro={erros.skills}>
        <Marcar
          rotulo="Perícias"
          opcoes={PERICIAS.map((x) => ({ valor: x, rotulo: NOME_DA_PERICIA[x] }))}
          valores={f.skills}
          maximo={2}
          aoMudar={(skills) => mudar({ skills })}
        />
      </Rotulado>
      <Rotulado titulo="Ferramenta">
        <Escolha
          rotulo="Ferramenta"
          formato="lista"
          vazia="Nenhuma"
          valor={f.tool}
          opcoes={(ferramentas ?? []).map((r) => ({ valor: r.slug, rotulo: r.name }))}
          aoMudar={(tool) => mudar({ tool })}
        />
      </Rotulado>
      <Rotulado
        titulo="Equipamento inicial"
        dica="O jogador escolhe entre isto e só 50 PO. Sem nenhum item, ganha só as moedas."
      >
        {f.items.length > 0 && (
          <span className="bj-chips">
            {f.items.map((x) => (
              <button
                key={x.slug}
                type="button"
                className="bj-chip hb-opcao"
                aria-label={`Tirar ${x.name}`}
                onClick={() => mudar({ items: f.items.filter((y) => y.slug !== x.slug) })}
              >
                {x.qty > 1 && `${x.qty}× `}
                {x.name} <X aria-hidden="true" size={13} strokeWidth={2} />
              </button>
            ))}
          </span>
        )}
        {f.items.length < MAXIMO_DE_ITENS && (
          <button
            type="button"
            className="bj-link inline-flex items-center gap-1 self-start"
            onClick={() => setCatalogo(true)}
          >
            <Plus aria-hidden="true" size={15} strokeWidth={2} /> Adicionar item do catálogo
          </button>
        )}
      </Rotulado>
      <ModalDoCatalogo
        aberto={catalogo}
        onFechar={() => setCatalogo(false)}
        titulo="Item do antecedente"
        tipos={['equipment']}
        aoAdicionar={(r) =>
          mudar({
            items: f.items.some((x) => x.slug === r.slug)
              ? f.items.map((x) => (x.slug === r.slug ? { ...x, qty: x.qty + 1 } : x))
              : [...f.items, { slug: r.slug, name: r.name, qty: 1 }],
          })
        }
      />
      <CampoDeLinha
        p={p}
        campo="gold"
        rotulo="Moedas (PO)"
        exemplo="Ex.: 50"
        maximo={5}
        teclado="numeric"
      />
      <CampoLongo
        p={p}
        campo="description"
        rotulo="Sobre o antecedente"
        exemplo="O que o personagem fazia antes da aventura."
        maximo={4000}
      />
    </>
  )
}
