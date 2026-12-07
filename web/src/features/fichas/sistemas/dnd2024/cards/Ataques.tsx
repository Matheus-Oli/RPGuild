import { useState } from 'react'
import { BotaoAdicionar, CampoDeTexto, CampoNumerico, Pilulas } from '../../../componentes/campos'
import { novoId } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import type { Ataque } from '../dados'
import { testeDeAcerto, testeDeDano } from '../testes'
import { AtivacaoLinha } from '../uso/Ativacoes'
import type { AtivacaoDaFicha } from '../motor'
import { useDnd, useNumeros } from '../useDnd'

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
            {(a, { mudar, remover }) => (
              <div className="fx-tab num">
                <div className="fx-tab-nome">
                  <CampoDeTexto
                    className="fx-nome"
                    rotulo="Nome do ataque"
                    placeholder="Nome"
                    valor={a.name}
                    aoMudar={(name) => mudar({ name })}
                  />
                  <CampoDeTexto
                    className="fx-pq"
                    rotulo={`Observações de ${a.name || 'ataque'}`}
                    placeholder="Observações"
                    valor={a.notes}
                    aoMudar={(notes) => mudar({ notes })}
                  />
                </div>
                <CampoDeTexto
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
                    aoMudar={(toHit) => mudar({ toHit })}
                  />
                  <BotaoDeRolar teste={testeDeAcerto(a)} tour="ficha-dadinho" />
                </span>
                <div className="fx-tab-nome">
                  <span className="fx-com-dado">
                    <CampoDeTexto
                      className="fx-dano"
                      rotulo={`Dano de ${a.name || 'ataque'}`}
                      placeholder="1d8+3"
                      valor={a.damage}
                      aoMudar={(damage) => mudar({ damage })}
                    />
                    <BotaoDeRolar teste={testeDeDano(a)} />
                  </span>
                  <CampoDeTexto
                    className="fx-pq"
                    rotulo={`Tipo de dano de ${a.name || 'ataque'}`}
                    placeholder="cortante"
                    valor={a.damageType}
                    aoMudar={(damageType) => mudar({ damageType })}
                  />
                </div>
                <BotaoRemover nome={a.name || 'ataque'} onClick={remover} />
              </div>
            )}
          </ListaEditavel>
          <BotaoAdicionar onClick={() => mudarLista((l) => [...l, novoAtaque()])}>
            Adicionar ataque
          </BotaoAdicionar>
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
