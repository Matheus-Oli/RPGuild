import { Star } from 'lucide-react'
import type { DadosCoc } from '../dados'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { useMudarComoMestre } from '../../../componentes/edicao'
import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import {
  AbasDoCard,
  BotaoAdicionar,
  CampoDeTexto,
  CampoNumerico,
  TextoLongo,
} from '../../../componentes/campos'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import { CAMPOS_DOS_ANTECEDENTES, type Pertence } from '../dados'
import { opcoesDaCampanha } from '../../../homebrew'
import { itemDaCriacao, useHomebrewDaFicha } from '../homebrew'
import { financas, valorDaPericia } from '../regras'
import { testeDePericia } from '../testes'
import { CAMPO_DOS_ANTECEDENTES } from '../textos'
import { useCoc, useEpoca } from '../useCoc'

export function Financas() {
  const { dados, mudarDados } = useCoc()
  const mudarMestre = useMudarComoMestre<DadosCoc>()
  const epoca = useEpoca()
  const nc = valorDaPericia(dados, 'creditRating')
  const f = financas(nc, epoca)
  const campo = (chave: 'spendingLevel' | 'cash' | 'assets', rotulo: string, sugestao: string) => (
    <div className="fx-def coc-fin">
      <span className="lb">{rotulo}</span>
      <EdicaoDoMestre>
        <CampoDeTexto
          rotulo={rotulo}
          placeholder={sugestao}
          valor={dados.finances[chave]}
          maxLength={80}
          aoMudar={(v) => mudarMestre({ finances: { [chave]: v } })}
        />
      </EdicaoDoMestre>
      <span className="fx-pq">Pela tabela: {sugestao}</span>
    </div>
  )
  return (
    <>
      <div className="coc-nc">
        <span className="lb">Nível de Crédito</span>
        <CampoNumerico
          className="coc-valor num"
          rotulo="Nível de Crédito"
          valor={nc}
          min={0}
          max={99}
          aoMudar={(value) => mudarDados({ skills: { creditRating: { value, improve: false } } })}
        />
        <BotaoDeRolar teste={testeDePericia(dados, 'creditRating')} />
        <span className="fx-chip coc-faixa">{f.faixa}</span>
        <span className="fx-pq">{epoca === '1920s' ? 'Anos 1920' : 'Era moderna'}</span>
      </div>
      {campo('spendingLevel', 'Nível de gastos', f.gastos)}
      {campo('cash', 'Dinheiro em mãos', f.dinheiro)}
      {campo('assets', 'Patrimônio', f.patrimonio)}
    </>
  )
}

export function Pertences() {
  const { dados, mudarDados } = useCoc()
  const daCampanha = useHomebrewDaFicha('item')
  const mudarLista = (mudar: (l: Pertence[]) => Pertence[]) =>
    mudarDados((d) => ({ possessions: mudar(d.possessions) }))
  return (
    <>
      <ListaEditavel
        itens={dados.possessions}
        aoMudar={mudarLista}
        nome={(p) => p.name}
        vazio={<p className="fx-pq">Nada anotado ainda.</p>}
      >
        {(p, { mudar, remover }) => (
          <div className="fx-row coc-pertence">
            <CampoDeTexto
              className="coc-pertence-nome"
              rotulo="Item"
              placeholder="Item"
              valor={p.name}
              maxLength={80}
              aoMudar={(name) => mudar({ name })}
            />
            <CampoDeTexto
              className="coc-pertence-nota"
              rotulo={`Notas de ${p.name || 'item'}`}
              placeholder="Notas"
              valor={p.notes}
              maxLength={200}
              aoMudar={(notes) => mudar({ notes })}
            />
            <BotaoRemover nome={p.name || 'item'} onClick={remover} />
          </div>
        )}
      </ListaEditavel>
      <div className="coc-adicionar-linha">
        {daCampanha.length > 0 && (
          <Escolha
            rotulo="Adicionar item da campanha"
            acao
            compacta
            placeholder="Adicionar item da campanha…"
            className="coc-adicionar"
            valor=""
            opcoes={opcoesDaCampanha(daCampanha)}
            aoMudar={(id) => {
              const c = daCampanha.find((x) => x.id === id)
              if (c) mudarLista((l) => [...l, itemDaCriacao(c)])
            }}
          />
        )}
        <BotaoAdicionar
          onClick={() => mudarLista((l) => [...l, { id: novoId(), name: '', notes: '' }])}
        >
          Adicionar item
        </BotaoAdicionar>
      </div>
    </>
  )
}

const ABAS = [
  { id: 'antecedentes', rotulo: 'Antecedentes' },
  { id: 'anotacoes', rotulo: 'Anotações' },
] as const

export function AntecedentesEAnotacoes() {
  const { dados, mudarDados, ficha, mudarNotas } = useCoc()
  const editavel = useEdicao()
  const [aba, setAba] = useState<(typeof ABAS)[number]['id']>('antecedentes')
  const anotacoes = typeof ficha.notes.text === 'string' ? ficha.notes.text : ''
  const chave = dados.backstory.keyConnection
  return (
    <>
      <AbasDoCard rotulo="Antecedentes ou anotações" opcoes={ABAS} valor={aba} aoMudar={setAba} />
      {aba === 'antecedentes' ? (
        <div className="pa-painel" role="tabpanel">
          {CAMPOS_DOS_ANTECEDENTES.map((campo) => {
            const rotulo = CAMPO_DOS_ANTECEDENTES[campo]
            const ehChave = chave === campo
            return (
              <div key={campo} className="fx-def">
                <span className="lb coc-antec-rotulo">
                  {rotulo}
                  <button
                    type="button"
                    className="coc-chave"
                    aria-pressed={ehChave}
                    aria-label={`${rotulo} é a conexão-chave`}
                    title="Conexão-chave: o que o investigador mais preza"
                    disabled={!editavel}
                    onClick={() =>
                      mudarDados({ backstory: { keyConnection: ehChave ? null : campo } })
                    }
                  >
                    <Star aria-hidden="true" size={14} strokeWidth={1.8} />
                  </button>
                </span>
                <TextoLongo
                  rotulo={rotulo}
                  placeholder="—"
                  valor={dados.backstory[campo]}
                  aoMudar={(v) => mudarDados({ backstory: { [campo]: v } })}
                />
              </div>
            )
          })}
        </div>
      ) : (
        <div className="pa-painel fx-anot" role="tabpanel">
          <TextoLongo
            className="fx-anot-txt"
            rotulo="Anotações"
            placeholder="Pistas, nomes, endereços, o que investigar na próxima sessão..."
            valor={anotacoes}
            aoMudar={(text) => mudarNotas({ text })}
          />
          <span className="fx-pq">Só você e o mestre veem as anotações.</span>
        </div>
      )}
    </>
  )
}
