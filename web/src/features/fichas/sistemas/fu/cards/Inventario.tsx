import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import {
  DANO_DO_FRAGMENTO,
  ITENS_DE_IP,
  RECUPERACAO_DA_POCAO,
  TIPOS_DO_FRAGMENTO,
  type ItemDeIp,
} from '../equipamento'
import {
  ipQueFalta,
  podeUsarEstoquePessoal,
  recarregarIp,
  usarItemDeIp,
  zenitPorIp,
} from '../inventario'
import { slTotal } from '../motor'
import { atualDa, ipMaximo } from '../regras'
import {
  SERVICOS,
  TRANSPORTES,
  comprarTransporte,
  motivoParaNaoPagarCusto,
  pagarServico,
  custoDoServico,
} from '../servicos'
import { useFu } from '../useFu'
import { custoEmZenit } from '../natural/comercio'
import { nomeDoCodigo, deDano } from '../textos'

/** O que aparece depois de usar o item (o efeito que a ficha não aplica sozinha). */
function textoDoUso(item: ItemDeIp, emMim: boolean, tipo: string) {
  if (item.efeito === 'dano')
    return `${item.nome}: ${DANO_DO_FRAGMENTO} de dano ${deDano(tipo)} na criatura escolhida.`
  if (item.efeito === 'descanso')
    return emMim
      ? `${item.nome}: você descansou (PV, PM e condições). Os outros descansam na ficha deles.`
      : `${item.nome}: o grupo pode descansar aqui.`
  if (emMim)
    return item.efeito === 'status'
      ? `${item.nome}: você se livrou de todas as condições.`
      : `${item.nome}: você recuperou até ${RECUPERACAO_DA_POCAO} ${item.efeito === 'mp' ? 'PM' : 'PV'}.`
  return `${item.nome} em outra criatura: ${item.resumo} Aplique na ficha dela.`
}

/**
 * Os itens de inventário padrão (livro, p. 104): gastam IP e o efeito vale na hora, na própria ficha
 * ou em outra criatura. Recarregar IP custa 10 zenit por ponto (p. 125).
 */
export function Inventario() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [emOutra, setEmOutra] = useState(false)
  const [tipo, setTipo] = useState<string>(TIPOS_DO_FRAGMENTO[0])
  const [aviso, setAviso] = useState('')
  const [estoque, setEstoque] = useState(false)
  const npEstoque = slTotal(dados, 'personal-stock')
  const ip = atualDa(dados, 'ip')
  const falta = ipQueFalta(dados)
  const daParaRecarregar = Math.min(
    falta,
    Math.floor(dados.inventory.zenit / Math.max(1, zenitPorIp(dados))),
  )

  const usar = (item: ItemDeIp) => {
    const emMim =
      !emOutra &&
      (item.efeito === 'mp' ||
        item.efeito === 'hp' ||
        item.efeito === 'status' ||
        item.efeito === 'descanso')
    const comEstoque = estoque && podeUsarEstoquePessoal(dados, item.ip)
    mudarDados((d) => usarItemDeIp(d, item, emMim, comEstoque))
    setAviso(
      textoDoUso(item, emMim, tipo) +
        (comEstoque ? ' Estoque Pessoal: 1 Ponto de Comércio no lugar dos PI.' : ''),
    )
  }

  return (
    <div className="fu-inventario">
      <p className="fx-pq m-0">
        <b className="num">
          {ip} / {ipMaximo(dados)}
        </b>{' '}
        PI · Zênites <b className="num">{dados.inventory.zenit}</b>
      </p>
      {editavel && (
        <Escolha
          rotulo="Em quem o item vale"
          formato="botoes"
          compacta
          valor={emOutra ? 'outra' : 'mim'}
          opcoes={[
            { valor: 'mim', rotulo: 'Em mim' },
            { valor: 'outra', rotulo: 'Em outra criatura' },
          ]}
          aoMudar={(v) => v && setEmOutra(v === 'outra')}
        />
      )}
      {editavel && npEstoque > 0 && (
        <label className="fu-marcar">
          <input type="checkbox" checked={estoque} onChange={(e) => setEstoque(e.target.checked)} />
          Estoque Pessoal: 1 Ponto de Comércio no lugar dos PI (até {npEstoque + 2} PI; tem{' '}
          {dados.commerce.points}). Vale também quando outro PJ gasta PI: desconte o ponto no card
          Comércio.
        </label>
      )}
      <ul className="fu-itens-ip">
        {ITENS_DE_IP.map((item) => (
          <li key={item.id} className="fu-item-ip">
            <span className="fu-item-ip-nome">
              <b>{item.nome}</b>
              <DicaInfo texto={item.resumo} />
            </span>
            <span className="fx-pq num">{item.ip} PI</span>
            {item.efeito === 'dano' && editavel && (
              <Escolha
                rotulo="Tipo de dano do Fragmento elemental"
                formato="lista"
                compacta
                valor={tipo}
                opcoes={TIPOS_DO_FRAGMENTO.map((t) => ({ valor: t, rotulo: nomeDoCodigo(t) }))}
                aoMudar={(t) => t && setTipo(t)}
              />
            )}
            {editavel && (
              <button
                type="button"
                className="fu-botao"
                disabled={ip < item.ip && !(estoque && podeUsarEstoquePessoal(dados, item.ip))}
                title={
                  estoque && podeUsarEstoquePessoal(dados, item.ip)
                    ? 'Gastar 1 Ponto de Comércio'
                    : ip < item.ip
                      ? `Faltam ${item.ip - ip} PI`
                      : `Gastar ${item.ip} PI`
                }
                onClick={() => usar(item)}
              >
                Usar
              </button>
            )}
          </li>
        ))}
      </ul>
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
      <ServicosETransporte />
      {editavel && (
        <div className="fx-row fu-recarga">
          <button
            type="button"
            className="fu-botao"
            disabled={daParaRecarregar < 1}
            onClick={() => mudarDados((d) => recarregarIp(d, 1))}
          >
            Recarregar 1 PI (−{zenitPorIp(dados)} z)
          </button>
          <button
            type="button"
            className="fu-botao"
            disabled={daParaRecarregar < 1}
            onClick={() => mudarDados((d) => recarregarIp(d, falta))}
          >
            {falta === 0
              ? 'PI cheio'
              : `Recarregar ${daParaRecarregar} (−${daParaRecarregar * zenitPorIp(dados)} z)`}
          </button>
        </div>
      )}
    </div>
  )
}

/** Serviços e transporte do livro (p. 124–125): tabela de consulta com "Pagar" e "Comprar". */
function ServicosETransporte() {
  const { dados, mudarDados } = useFu()
  const editavel = useEdicao()
  const [aviso, setAviso] = useState('')
  const aplicar = (r: ReturnType<typeof pagarServico>, texto: string) => {
    if (typeof r === 'string') return setAviso(r)
    mudarDados(() => r)
    setAviso(texto)
  }
  return (
    <details className="fu-guia">
      <summary>Serviços e transporte</summary>
      <p className="fx-pq m-0">
        Preços de guia: o mestre ajusta ao mundo. Ração e combustível não precisam ser comprados, e
        a montaria comprada assim não luta (para isso, o Companheiro Fiel do Andarilho).
      </p>
      <table className="fu-tabela">
        <thead>
          <tr>
            <th>Serviço</th>
            <th>Custo</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {SERVICOS.map((s) => {
            const custo = custoDoServico(dados, s)
            const motivo = motivoParaNaoPagarCusto(dados, custo)
            return (
              <tr key={s.id}>
                <td>
                  {s.nome}
                  <DicaInfo texto={`${s.grupo}: ${s.descricao}`} />
                </td>
                <td className="num">
                  {custo !== s.custo && <s className="text-muted-foreground">{s.custo}</s>} {custo}{' '}
                  z
                </td>
                <td>
                  {editavel && s.id !== 'ip-recharge' && (
                    <button
                      type="button"
                      className="fu-botao"
                      disabled={!!motivo}
                      title={motivo ?? `Pagar ${custo} z`}
                      onClick={() =>
                        aplicar(pagarServico(dados, s), `${s.nome}: pagou ${custo} z.`)
                      }
                    >
                      Pagar
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <table className="fu-tabela">
        <thead>
          <tr>
            <th>Transporte</th>
            <th>Custo</th>
            <th>Passageiros</th>
            <th>Viagem</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {TRANSPORTES.map((t) => {
            const custo = custoEmZenit(dados, t.custo)
            const motivo = motivoParaNaoPagarCusto(dados, custo)
            return (
              <tr key={t.id}>
                <td>{t.nome}</td>
                <td className="num">{custo.toLocaleString('pt-BR')} z</td>
                <td>{t.passageiros}</td>
                <td className="num">
                  ×{t.distancia}
                  {t.espaco && (
                    <DicaInfo
                      texto={`Espaço (planetária / interplanetária / interestelar): ${t.espaco}`}
                    />
                  )}
                </td>
                <td>
                  {editavel && (
                    <button
                      type="button"
                      className="fu-botao"
                      disabled={!!motivo}
                      title={motivo ?? `Comprar por ${custo} z`}
                      onClick={() =>
                        aplicar(
                          comprarTransporte(dados, t),
                          `${t.nome} comprado por ${custo.toLocaleString('pt-BR')} z e posto na mochila.`,
                        )
                      }
                    >
                      Comprar
                    </button>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </details>
  )
}
