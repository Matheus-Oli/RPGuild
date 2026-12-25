import { useState } from 'react'
import {
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
  Pilulas,
  TextoLongo,
} from '../../../componentes/campos'
import { DaCampanha } from '../../../componentes/DaCampanha'
import { novoId } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import { useEdicao } from '../../../componentes/edicao'
import { ATRIBUTOS, TIPOS_DE_ATAQUE, type Ataque, type Atributo, type TipoDeAtaque } from '../dados'
import { ataqueNaFicha, partesDaCriacao } from '../homebrew'
import { NOME_DO_ATRIBUTO } from '../textos'
import { useCriticos } from '../uso/criticos'
import { testeDeAcerto, testeDeDano } from '../testes'
import { AtivacaoLinha } from '../uso/Ativacoes'
import type { AtivacaoDaFicha } from '../motor'
import { useDnd, useNumeros } from '../useDnd'
import { Escolha } from '@/components/comum/Escolha'

const FILTROS = [
  { id: 'todas', rotulo: 'Todas' },
  { id: 'ataque', rotulo: 'Ataque' },
  { id: 'acao', rotulo: 'Ação' },
  { id: 'bonus', rotulo: 'Ação bônus' },
  { id: 'reacao', rotulo: 'Reação' },
  { id: 'outras', rotulo: 'Outras' },
] as const
type Filtro = (typeof FILTROS)[number]['id']

/** O que cada tipo de ação permite (texto fixo, até o Conteúdo D&D trazer as da classe). */
const SECOES: {
  id: Exclude<Filtro, 'todas' | 'ataque'>
  nome: string
  itens: [string, string][]
}[] = [
  {
    id: 'acao',
    nome: 'Ação',
    itens: [
      [
        'Ações padrão',
        'Atacar, Correr, Desengajar, Esconder-se, Esquivar, Influenciar, Ajudar, Estudar, Preparar, Procurar, Usar Magia, Usar Objeto.',
      ],
    ],
  },
  {
    id: 'bonus',
    nome: 'Ação bônus',
    itens: [
      [
        'Só quando algo permite',
        'Uma característica, uma magia ou o ataque com uma segunda arma leve.',
      ],
    ],
  },
  {
    id: 'reacao',
    nome: 'Reação',
    itens: [
      [
        'Ataque de Oportunidade',
        'Quando um inimigo que você vê sai do seu alcance, você pode fazer um ataque corpo a corpo contra ele.',
      ],
    ],
  },
  {
    id: 'outras',
    nome: 'Outras',
    itens: [
      [
        'Interagir com um objeto',
        'Abrir uma porta ou sacar uma arma faz parte do movimento ou da ação, sem gastar o turno.',
      ],
    ],
  },
]

/** Em que seção a ação com ativação aparece (sem ação ou especial: Outras). */
const SECAO_DA_ACAO: Record<string, Exclude<Filtro, 'todas' | 'ataque'>> = {
  action: 'acao',
  bonusAction: 'bonus',
  reaction: 'reacao',
  free: 'outras',
  special: 'outras',
}

const NOME_DO_TIPO_DE_ATAQUE: Record<TipoDeAtaque, string> = {
  melee: 'Corpo a corpo',
  ranged: 'À distância',
  spell: 'Magia',
  unarmed: 'Desarmado',
}

const novoAtaque = (): Ataque => ({
  id: novoId(),
  name: '',
  range: '',
  toHit: 0,
  damage: '',
  damageType: '',
  notes: '',
})

export function Ataques() {
  const { dados, mudarDados } = useDnd()
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const n = useNumeros()
  const editavel = useEdicao()
  const criticos = useCriticos((s) => s.criticos)
  const marcarCritico = useCriticos((s) => s.marcar)
  // As ativações das magias só ligam conjurando: aparecem em "Ligadas agora" enquanto valem.
  const ligadas = n.ativacoes.filter((a) => a.ligada)
  const daSecao = (id: string) =>
    n.ativacoes.filter((a) => a.via !== 'magia' && SECAO_DA_ACAO[a.ativacao.action] === id)
  const mudarLista = (f: (l: Ataque[]) => Ataque[]) =>
    mudarDados((d) => ({ attacks: f(d.attacks) }))

  return (
    <>
      <Pilulas rotulo="Filtrar ações" opcoes={FILTROS} valor={filtro} aoMudar={setFiltro} />
      {ligadas.length > 0 && (
        <div className="ac-sec">
          <div className="lb fx-sub">Ligadas agora</div>
          {ligadas.map((a: AtivacaoDaFicha) => (
            <AtivacaoLinha key={a.id} a={a} />
          ))}
        </div>
      )}
      {(filtro === 'todas' || filtro === 'ataque') && (
        <>
          <div className="lb fx-sub">Ataques</div>
          <div className="fx-tab fx-tab-cab lb">
            <span>Arma</span>
            <span>Alcance</span>
            <span>Acerto</span>
            <span>Dano</span>
            <span />
          </div>
          <ListaEditavel
            itens={dados.attacks}
            aoMudar={mudarLista}
            nome={(a) => a.name}
            vazio={<p className="fx-pq">Nenhum ataque ainda. Adicione as suas armas e ataques.</p>}
          >
            {(gravado, { mudar, remover }) => {
              const a = ataqueNaFicha(gravado, n)
              // Digitar por cima da conta da arma do mestre: daí em diante vale o que está na ficha.
              const mudarAMao = (r: Partial<Ataque>) =>
                mudar(
                  a.auto
                    ? {
                        toHit: a.toHit,
                        damage: a.damage,
                        ability: a.ability,
                        auto: undefined,
                        ...r,
                      }
                    : r,
                )
              return (
                <div className="fx-tab num">
                  <div className="fx-tab-nome">
                    <CampoDeTexto
                      className="fx-nome"
                      rotulo="Nome do ataque"
                      placeholder="Nome"
                      valor={a.name}
                      aoMudar={(name) => mudar({ name })}
                    />
                    <TextoLongo
                      className="fx-pq"
                      rotulo={`Observações de ${a.name || 'ataque'}`}
                      placeholder="Observações"
                      valor={a.notes}
                      aoMudar={(notes) => mudar({ notes })}
                    />
                    {/* O tipo e o atributo dizem a quais bônus de ativação o ataque dá direito (Fúria: FOR, corpo a corpo). */}
                    <span className="at-meta">
                      <Escolha
                        rotulo={`Tipo de ${a.name || 'ataque'}`}
                        compacta
                        desmarcavel
                        desligada={!editavel}
                        valor={a.kind ?? ''}
                        opcoes={TIPOS_DE_ATAQUE.map((k) => ({
                          valor: k,
                          rotulo: NOME_DO_TIPO_DE_ATAQUE[k],
                        }))}
                        aoMudar={(v) =>
                          mudar({ kind: (v || undefined) as TipoDeAtaque | undefined })
                        }
                      />
                      <Escolha
                        rotulo={`Atributo de ${a.name || 'ataque'}`}
                        compacta
                        desmarcavel
                        desligada={!editavel}
                        valor={a.ability ?? ''}
                        opcoes={ATRIBUTOS.map((k) => ({
                          valor: k,
                          rotulo: NOME_DO_ATRIBUTO[k].sigla,
                        }))}
                        aoMudar={(v) =>
                          mudarAMao({ ability: (v || undefined) as Atributo | undefined })
                        }
                      />
                    </span>
                  </div>
                  <CampoDeTexto
                    caber
                    rotulo={`Alcance de ${a.name || 'ataque'}`}
                    placeholder="1,5 m"
                    valor={a.range}
                    aoMudar={(range) => mudar({ range })}
                  />
                  <span className="fx-bonus fx-bonus-ed">
                    {a.toHit >= 0 && <span aria-hidden="true">+</span>}
                    <CampoNumerico
                      rotulo={`Acerto de ${a.name || 'ataque'}`}
                      valor={a.toHit}
                      min={-99}
                      max={99}
                      aoMudar={(toHit) => mudarAMao({ toHit })}
                    />
                    <BotaoDeRolar teste={testeDeAcerto(a, n)} tour="ficha-dadinho" />
                  </span>
                  <div className="fx-tab-nome">
                    <span className="fx-com-dado">
                      <CampoDeTexto
                        caber
                        className="fx-dano"
                        rotulo={`Dano de ${a.name || 'ataque'}`}
                        placeholder="1d8+3"
                        valor={a.damage}
                        aoMudar={(damage) => mudarAMao({ damage })}
                      />
                      <BotaoDeRolar teste={testeDeDano(a, n)} />
                    </span>
                    <CampoDeTexto
                      className="fx-pq"
                      rotulo={`Tipo de dano de ${a.name || 'ataque'}`}
                      placeholder="cortante"
                      valor={a.damageType}
                      aoMudar={(damageType) => mudar({ damageType })}
                    />
                    {criticos[a.id] ? (
                      <span className="at-crit">
                        <b>Crítico!</b> O próximo dano rola os dados em dobro.
                        {editavel && (
                          <button
                            type="button"
                            className="bj-link"
                            onClick={() => marcarCritico(a.id, null)}
                          >
                            Tirar
                          </button>
                        )}
                      </span>
                    ) : (
                      editavel && (
                        <button
                          type="button"
                          className="bj-link at-crit-bt"
                          title="Contra alvo Paralisado ou Inconsciente a até 1,5 m, o acerto é crítico. A ficha não sabe o alvo: ligue à mão."
                          onClick={() => marcarCritico(a.id, 'manual')}
                        >
                          Tratar como crítico
                        </button>
                      )
                    )}
                  </div>
                  <BotaoRemover nome={a.name || 'ataque'} onClick={remover} />
                </div>
              )
            }}
          </ListaEditavel>
          <div className="ct-adicionar">
            <BotaoAdicionar onClick={() => mudarLista((l) => [...l, novoAtaque()])}>
              Adicionar ataque
            </BotaoAdicionar>
            <DaCampanha rotulo="Arma da campanha" tipos={['weapon']} partes={partesDaCriacao} />
          </div>
        </>
      )}
      {SECOES.filter((s) => filtro === 'todas' || filtro === s.id).map((s) => (
        <div key={s.id} className="ac-sec">
          <div className="lb fx-sub">{s.nome}</div>
          {daSecao(s.id)
            .filter((a) => !a.ligada)
            .map((a) => (
              <AtivacaoLinha key={a.id} a={a} />
            ))}
          {s.itens.map(([nome, texto]) => (
            <p key={nome} className="ac-it">
              <b>{nome}.</b> {texto}
            </p>
          ))}
        </div>
      ))}
    </>
  )
}
