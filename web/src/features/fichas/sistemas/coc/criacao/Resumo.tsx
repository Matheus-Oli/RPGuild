import { Bloco } from '../../dnd2024/criacao/componentes'
import { CARACTERISTICAS } from '../dados'
import {
  danoExtraECorpo,
  financas,
  metade,
  movimento,
  pmMaximo,
  pvMaximo,
  quinto,
  sanidadeInicial,
  valorDaPericia,
} from '../regras'
import { CAMPO_DOS_ANTECEDENTES, NOME_DA_CARACTERISTICA } from '../textos'
import { nomeDaPericia, periciasComPontos, valorFinal } from './estado'
import type { PropsDoPasso } from './passos'

/** A tela final: os números que o motor calcula da ficha montada, antes do "Criar". */
export function Resumo({ estado: e, ficha, finais, epoca }: PropsDoPasso) {
  if (!finais) return <p className="fx-pq">Role as características primeiro.</p>
  const { danoExtra, corpo } = danoExtraECorpo(ficha)
  const mov = movimento(ficha)
  const nc = valorDaPericia(ficha, 'creditRating')
  const f = financas(nc, epoca)
  const pericias = periciasComPontos(e)
    .map((id) => ({ id, nome: nomeDaPericia(id), valor: valorFinal(e, id, finais) }))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
  const id = ficha.identity

  return (
    <>
      <Bloco titulo="Investigador">
        <p>
          <b>{[id.occupation, id.age ? `${id.age} anos` : ''].filter(Boolean).join(' · ')}</b>
          <br />
          <span className="fx-pq">
            {[id.gender, id.residence, id.birthplace && `nascido em ${id.birthplace}`]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </p>
        <div className="cr-numeros">
          {[
            ['PV', String(pvMaximo(ficha)), '(CON + TAM) / 10'],
            ['Sanidade', String(sanidadeInicial(ficha)), 'Igual ao POD'],
            ['PM', String(pmMaximo(ficha)), 'POD / 5'],
            ['Sorte', String(ficha.luck.current), 'Rolada na criação'],
            [
              'MOV',
              String(mov.valor),
              mov.pelaIdade
                ? `${mov.base} menos ${mov.pelaIdade} pela idade`
                : 'Por FOR, DES e TAM',
            ],
            ['Dano Extra', danoExtra, 'Pela soma de FOR e TAM'],
            ['Corpo', String(corpo), 'Pela soma de FOR e TAM'],
          ].map(([rotulo, valor, dica]) => (
            <div key={rotulo} className="cr-numero" title={dica}>
              <span className="lb">{rotulo}</span>
              <b>{valor}</b>
            </div>
          ))}
        </div>
      </Bloco>
      <Bloco titulo="Características">
        <div className="cr-numeros">
          {CARACTERISTICAS.map((c) => (
            <div key={c} className="cr-numero" title={NOME_DA_CARACTERISTICA[c].nome}>
              <span className="lb">{NOME_DA_CARACTERISTICA[c].sigla}</span>
              <b>{finais[c]}</b>
              <span className="fx-pq">
                {metade(finais[c])} · {quinto(finais[c])}
              </span>
            </div>
          ))}
        </div>
      </Bloco>
      <Bloco titulo="Perícias com pontos">
        <p className="fx-pq">As outras ficam com a base na ficha.</p>
        <ul className="cr-itens cr-colunas">
          {pericias.map((p) => (
            <li key={p.id}>
              {p.nome}: <b>{p.valor}</b>{' '}
              <span className="fx-pq">
                ({metade(p.valor)} · {quinto(p.valor)})
              </span>
            </li>
          ))}
        </ul>
      </Bloco>
      <Bloco titulo="Finanças e pertences">
        <p>
          Nível de Crédito {nc} ({f.faixa.toLowerCase()}): {f.dinheiro} em mãos, patrimônio{' '}
          {f.patrimonio.toLowerCase()}, gastos de {f.gastos}.
        </p>
        {ficha.possessions.length > 0 && (
          <p className="fx-pq">{ficha.possessions.map((p) => p.name).join(', ')}.</p>
        )}
        {e.conexaoChave && (
          <p className="fx-pq">Conexão-chave: {CAMPO_DOS_ANTECEDENTES[e.conexaoChave]}.</p>
        )}
      </Bloco>
    </>
  )
}
