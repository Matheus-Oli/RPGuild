import { AlertTriangle, Check, Clock } from 'lucide-react'
import { useState } from 'react'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { useVisaoGeral, type Uso, type VisaoGeral as Dados } from '@/lib/api/administracao'
import { diaEHora, quandoFoi } from '@/lib/datas'
import { colunasDoPeriodo, type Periodo } from './crescimento'
import { GraficoDeColunas } from './GraficoDeColunas'

const numero = (n: number) => n.toLocaleString('pt-BR')

const MEGA = 1024 * 1024
const GIGA = 1024 * MEGA
const tamanho = (bytes: number) => {
  const [valor, unidade] = bytes >= GIGA ? [bytes / GIGA, 'GB'] : [bytes / MEGA, 'MB']
  return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: valor < 10 ? 1 : 0 })} ${unidade}`
}

/** A partir de quanto do limite a barra muda de cor. */
const ATENCAO = 0.75
const CHEIO = 0.9

function Total({ nome, valor, detalhe }: { nome: string; valor: number; detalhe?: string }) {
  return (
    <div className="ad-cartao ad-total">
      <span>{nome}</span>
      <strong>{numero(valor)}</strong>
      {detalhe && <span>{detalhe}</span>}
    </div>
  )
}

function Medida({ nome, uso }: { nome: string; uso: Uso }) {
  if (uso.used === null || !uso.limit)
    return (
      <li className="ad-medida">
        <span>
          {nome} <span>Não deu para medir</span>
        </span>
      </li>
    )
  const parte = Math.min(1, uso.used / uso.limit)
  const nivel = parte >= CHEIO ? 'cheio' : parte >= ATENCAO ? 'atencao' : undefined
  return (
    <li className="ad-medida">
      <span>
        {nome}
        <span>
          {nivel && (
            <strong className="text-tinta">
              {nivel === 'cheio' ? 'Quase cheio' : 'Perto do limite'} ·{' '}
            </strong>
          )}
          {tamanho(uso.used)} de {tamanho(uso.limit)}
        </span>
      </span>
      <div
        className="ad-barra"
        data-nivel={nivel}
        role="meter"
        aria-label={nome}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(parte * 100)}
      >
        <i style={{ width: `${parte * 100}%` }} />
      </div>
    </li>
  )
}

function Crescimento({ dias }: { dias: Dados['growth'] }) {
  const [periodo, setPeriodo] = useState<Periodo>('30')
  const colunas = colunasDoPeriodo(dias, periodo)
  return (
    <section className="ad-cartao" aria-labelledby="ad-crescimento">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="ad-crescimento">Contas e campanhas novas</h2>
        <Pilulas
          rotulo="Período"
          opcoes={[
            { id: '7', rotulo: '7 dias' },
            { id: '30', rotulo: '30 dias' },
            { id: 'tudo', rotulo: 'Tudo' },
          ]}
          valor={periodo}
          aoMudar={setPeriodo}
        />
      </div>
      <div className="ad-dupla">
        <GraficoDeColunas
          titulo="Contas"
          colunas={colunas.map((c) => ({ rotulo: c.rotulo, valor: c.accounts }))}
        />
        <GraficoDeColunas
          titulo="Campanhas"
          colunas={colunas.map((c) => ({ rotulo: c.rotulo, valor: c.campaigns }))}
        />
      </div>
    </section>
  )
}

function Situacao({ dados }: { dados: Dados }) {
  const { backup, errors, serverSince } = dados
  return (
    <section className="ad-cartao" aria-labelledby="ad-situacao">
      <h2 id="ad-situacao">Backup e erros</h2>
      {backup ? (
        <p className="ad-situacao">
          {backup.ok ? (
            <Check aria-hidden="true" size={18} strokeWidth={2.2} className="text-azul-escuro" />
          ) : (
            <AlertTriangle aria-hidden="true" size={18} strokeWidth={2} className="text-vinho" />
          )}
          <span>
            {backup.ok
              ? `Último backup feito ${diaEHora(backup.at)}.`
              : `O backup falhou ${diaEHora(backup.at)}${backup.step ? `, na etapa: ${backup.step}` : ''}.`}
          </span>
        </p>
      ) : (
        <p className="ad-situacao">
          <Clock aria-hidden="true" size={18} strokeWidth={2} />
          <span>Ainda sem notícia do backup. Aparece depois do próximo, às 4h30.</span>
        </p>
      )}
      <p className="ad-situacao">
        {errors.length ? (
          <AlertTriangle aria-hidden="true" size={18} strokeWidth={2} className="text-vinho" />
        ) : (
          <Check aria-hidden="true" size={18} strokeWidth={2.2} className="text-azul-escuro" />
        )}
        <span>
          {errors.length ? 'Erros' : 'Nenhum erro'} desde que o servidor ligou,{' '}
          {diaEHora(serverSince)}.
        </span>
      </p>
      {errors.length > 0 && (
        <ul className="ad-erros">
          {errors.map((e) => (
            <li key={`${e.source}${e.message}`}>
              {e.message}
              <span>
                {[e.source, quandoFoi(e.at), e.count > 1 && `${numero(e.count)} vezes`]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Quanto o site é usado e como está o servidor. Só totais: nada de dentro das campanhas. */
export function VisaoGeral() {
  const { data: d, isError, refetch } = useVisaoGeral()
  if (!d)
    return (
      <p className="m-0 text-muted-foreground">
        {isError ? 'Não foi possível carregar. ' : 'Carregando…'}
        {isError && (
          <button type="button" className="bj-link" onClick={() => void refetch()}>
            Tentar de novo
          </button>
        )}
      </p>
    )

  const naSemana = (n: number) => `${numero(n)} nesta semana`
  return (
    <>
      <div className="ad-totais">
        <Total nome="Contas" valor={d.accounts.total} detalhe={naSemana(d.accounts.newThisWeek)} />
        <Total
          nome="Campanhas"
          valor={d.campaigns.total}
          detalhe={naSemana(d.campaigns.newThisWeek)}
        />
        <Total
          nome="Fichas"
          valor={d.characters.total}
          detalhe={naSemana(d.characters.newThisWeek)}
        />
        <Total nome="Entraram em 7 dias" valor={d.active7} detalhe="pessoas" />
        <Total nome="Entraram em 30 dias" valor={d.active30} detalhe="pessoas" />
      </div>
      <Crescimento dias={d.growth} />
      <div className="ad-dupla">
        <section className="ad-cartao" aria-labelledby="ad-espaco">
          <h2 id="ad-espaco">Espaço e memória</h2>
          <ul className="ad-medidas">
            <Medida nome="Banco de dados" uso={d.usage.database} />
            <Medida nome="Imagens" uso={d.usage.images} />
            <Medida nome="Músicas" uso={d.usage.music} />
            <Medida nome="Disco do servidor" uso={d.usage.disk} />
            <Medida nome="Memória do servidor" uso={d.usage.memory} />
          </ul>
        </section>
        <section className="ad-cartao" aria-labelledby="ad-sistemas">
          <h2 id="ad-sistemas">Por sistema</h2>
          <table className="ad-tabela">
            <thead>
              <tr>
                <th scope="col">Sistema</th>
                <th scope="col">Campanhas</th>
                <th scope="col">Criações na oficina</th>
              </tr>
            </thead>
            <tbody>
              {d.systems.map((s) => (
                <tr key={s.system}>
                  <th scope="row">{s.name}</th>
                  <td>{numero(s.campaigns)}</td>
                  <td>{numero(s.workshopItems)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
      <Situacao dados={d} />
    </>
  )
}
