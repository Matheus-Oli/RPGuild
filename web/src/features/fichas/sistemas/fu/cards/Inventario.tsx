import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import {
  DANO_DO_FRAGMENTO,
  ITENS_DE_IP,
  RECUPERACAO_DA_POCAO,
  TIPOS_DO_FRAGMENTO,
  ZENIT_POR_IP,
  type ItemDeIp,
} from '../equipamento'
import { ipQueFalta, recarregarIp, usarItemDeIp } from '../inventario'
import { atualDa, ipMaximo } from '../regras'
import { useFu } from '../useFu'

/** O que aparece depois de usar o item (o efeito que a ficha não aplica sozinha). */
function textoDoUso(item: ItemDeIp, emMim: boolean, tipo: string) {
  if (item.efeito === 'dano')
    return `${item.nome}: ${DANO_DO_FRAGMENTO} de dano ${tipo} na criatura escolhida.`
  if (item.efeito === 'descanso')
    return emMim
      ? `${item.nome}: você descansou (HP, MP e status recuperados). Os outros descansam na ficha deles.`
      : `${item.nome}: o grupo pode descansar aqui.`
  if (emMim)
    return item.efeito === 'status'
      ? `${item.nome}: você se livrou de todos os status.`
      : `${item.nome}: você recuperou até ${RECUPERACAO_DA_POCAO} ${item.efeito === 'mp' ? 'MP' : 'HP'}.`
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
  const ip = atualDa(dados, 'ip')
  const falta = ipQueFalta(dados)
  const daParaRecarregar = Math.min(falta, Math.floor(dados.inventory.zenit / ZENIT_POR_IP))

  const usar = (item: ItemDeIp) => {
    const emMim =
      !emOutra &&
      (item.efeito === 'mp' ||
        item.efeito === 'hp' ||
        item.efeito === 'status' ||
        item.efeito === 'descanso')
    mudarDados((d) => usarItemDeIp(d, item, emMim))
    setAviso(textoDoUso(item, emMim, tipo))
  }

  return (
    <div className="fu-inventario">
      <p className="fx-pq m-0">
        <b className="num">
          {ip} / {ipMaximo(dados)}
        </b>{' '}
        IP · Zenit <b className="num">{dados.inventory.zenit}</b>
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
      <ul className="fu-itens-ip">
        {ITENS_DE_IP.map((item) => (
          <li key={item.id} className="fu-item-ip">
            <span className="fu-item-ip-nome">
              <b>{item.nome}</b>
              <DicaInfo texto={item.resumo} />
            </span>
            <span className="fx-pq num">{item.ip} IP</span>
            {item.efeito === 'dano' && editavel && (
              <Escolha
                rotulo="Tipo de dano do Elemental Shard"
                formato="lista"
                compacta
                valor={tipo}
                opcoes={TIPOS_DO_FRAGMENTO.map((t) => ({ valor: t, rotulo: t }))}
                aoMudar={(t) => t && setTipo(t)}
              />
            )}
            {editavel && (
              <button
                type="button"
                className="fu-botao"
                disabled={ip < item.ip}
                title={ip < item.ip ? `Faltam ${item.ip - ip} IP` : `Gastar ${item.ip} IP`}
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
      {editavel && (
        <div className="fx-row fu-recarga">
          <button
            type="button"
            className="fu-botao"
            disabled={daParaRecarregar < 1}
            onClick={() => mudarDados((d) => recarregarIp(d, 1))}
          >
            Recarregar 1 IP (−{ZENIT_POR_IP} z)
          </button>
          <button
            type="button"
            className="fu-botao"
            disabled={daParaRecarregar < 1}
            onClick={() => mudarDados((d) => recarregarIp(d, falta))}
          >
            {falta === 0
              ? 'IP cheio'
              : `Recarregar ${daParaRecarregar} (−${daParaRecarregar * ZENIT_POR_IP} z)`}
          </button>
        </div>
      )}
    </div>
  )
}
