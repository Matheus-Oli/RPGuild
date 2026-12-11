import { Brain } from 'lucide-react'
import { perdaDeSanidadeValida } from '@/features/rolagens/formula'
import { useBandeja } from '@/features/rolagens/estado'
import { useCampanha } from '@/lib/api/campanhas'
import { avisar } from '@/lib/avisos'
import { CampoDeTexto, CampoNumerico, TextoLongo } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { useEdicao } from '../../../componentes/edicao'
import { Rolavel } from '../../../componentes/Rolavel'
import { CARACTERISTICAS, type Caracteristica } from '../dados'
import { danoExtraECorpo, movimento, pmMaximo, pvMaximo, trio, valorDaPericia } from '../regras'
import { testeDeCaracteristica, testeDePericia } from '../testes'
import { NOME_DA_CARACTERISTICA } from '../textos'
import { useCoc } from '../useCoc'
import { MetadeEQuinto } from './Trio'

/**
 * A ficha simplificada de NPC e criatura (passo 6): o bloco de estatísticas do livro (cap. 14).
 * Características (as que a criatura não tem somem), PV, PM, MOV, Dano Extra e Corpo, que podem ser
 * escritos à mão (vazio = a conta do investigador), armadura, ataques por rodada e Esquivar. Os
 * ataques ficam no card de armas (com a chance própria) e as perícias, no de perícias.
 */
export function FichaDaCriatura() {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  const c = dados.creature
  const visiveis = CARACTERISTICAS.filter((x) => !c.hidden.includes(x))
  const { danoExtra, corpo } = danoExtraECorpo({ ...dados, kind: 'investigator' })
  const calculado = { ...dados, kind: 'investigator' as const }
  const esquivar = trio(valorDaPericia(dados, 'dodge'))
  const alternar = (x: Caracteristica) =>
    mudarDados({
      creature: {
        hidden: c.hidden.includes(x) ? c.hidden.filter((h) => h !== x) : [...c.hidden, x],
      },
    })

  return (
    <div className="flex flex-col gap-2">
      <label className="fx-def">
        <span className="lb">O que é</span>
        <CampoDeTexto
          rotulo="O que é"
          placeholder="Ex.: Carniçal, cultista, abissal"
          valor={c.type}
          maxLength={60}
          aoMudar={(type) => mudarDados({ creature: { type } })}
        />
      </label>
      <div className="coc-carac">
        {visiveis.map((x) => {
          const { sigla, nome } = NOME_DA_CARACTERISTICA[x]
          const t = trio(dados.characteristics[x])
          return (
            <div key={x} className="ft coc-carac-item">
              <Rolavel teste={testeDeCaracteristica(dados, x)} className="lb coc-carac-sigla">
                <span title={nome}>{sigla}</span>
              </Rolavel>
              <CampoNumerico
                className="coc-carac-valor num"
                rotulo={nome}
                valor={t.valor}
                min={0}
                max={999}
                aoMudar={(v) => mudarDados({ characteristics: { [x]: v } })}
              />
              <MetadeEQuinto t={t} />
            </div>
          )
        })}
      </div>
      {editavel && (
        <div className="coc-criatura-ocultar">
          <span className="fx-pq">Tem:</span>
          {CARACTERISTICAS.map((x) => (
            <button
              key={x}
              type="button"
              className="bj-chip"
              aria-pressed={!c.hidden.includes(x)}
              title={`${NOME_DA_CARACTERISTICA[x].nome}: ${c.hidden.includes(x) ? 'mostrar' : 'esconder'}`}
              onClick={() => alternar(x)}
            >
              {NOME_DA_CARACTERISTICA[x].sigla}
            </button>
          ))}
        </div>
      )}
      <div className="coc-criatura-linhas num">
        <div className="ft">
          <span className="lb">
            PV máx.
            <DicaInfo
              texto={`Vazio: (CON + TAM) / 10 = ${pvMaximo(calculado)}. Escreva o do bloco da criatura.`}
            />
          </span>
          <CampoNumerico
            className="fx-val2"
            rotulo="PV máximo"
            valor={pvMaximo(dados)}
            min={0}
            max={9999}
            aoMudar={(hpMax) => mudarDados({ creature: { hpMax } })}
          />
        </div>
        <div className="ft">
          <span className="lb">
            PM máx.
            <DicaInfo texto={`Vazio: POD / 5 = ${pmMaximo(calculado)}.`} />
          </span>
          <CampoNumerico
            className="fx-val2"
            rotulo="PM máximo"
            valor={pmMaximo(dados)}
            min={0}
            max={9999}
            aoMudar={(mpMax) => mudarDados({ creature: { mpMax } })}
          />
        </div>
        <div className="ft">
          <span className="lb">MOV</span>
          <CampoDeTexto
            className="fx-val2"
            rotulo="Movimento"
            placeholder={String(movimento(calculado).valor)}
            valor={c.move}
            maxLength={40}
            aoMudar={(move) => mudarDados({ creature: { move } })}
          />
        </div>
        <div className="ft">
          <span className="lb">
            Dano Extra
            <DicaInfo texto={`Vazio: pela FOR + TAM (${danoExtra}).`} />
          </span>
          <CampoDeTexto
            className="fx-val2"
            rotulo="Dano Extra"
            placeholder={danoExtra}
            valor={c.damageBonus}
            maxLength={20}
            aoMudar={(damageBonus) => mudarDados({ creature: { damageBonus } })}
          />
        </div>
        <div className="ft">
          <span className="lb">
            Corpo
            <DicaInfo texto={`Pela FOR + TAM: ${corpo}.`} />
          </span>
          <CampoNumerico
            className="fx-val2"
            rotulo="Corpo"
            valor={danoExtraECorpo(dados).corpo}
            min={-9}
            max={99}
            aoMudar={(build) => mudarDados({ creature: { build } })}
          />
        </div>
        <div className="ft">
          <span className="lb">Armadura</span>
          <CampoNumerico
            className="fx-val2"
            rotulo="Armadura"
            valor={dados.armor.points}
            min={0}
            max={99}
            aoMudar={(points) => mudarDados({ armor: { points } })}
          />
        </div>
        <div className="ft">
          <span className="lb" title="Ataques por rodada">
            Ataques
          </span>
          <CampoDeTexto
            className="fx-val2"
            rotulo="Ataques por rodada"
            placeholder="1"
            valor={c.attacksPerRound}
            maxLength={60}
            aoMudar={(attacksPerRound) => mudarDados({ creature: { attacksPerRound } })}
          />
        </div>
        <div className="ft">
          <Rolavel teste={testeDePericia(dados, 'dodge')} className="lb">
            Esquivar
          </Rolavel>
          <CampoNumerico
            className="fx-val2"
            rotulo="Esquivar"
            valor={esquivar.valor}
            min={0}
            max={999}
            aoMudar={(value) => mudarDados({ skills: { dodge: { value, improve: false } } })}
          />
          <MetadeEQuinto t={esquivar} />
        </div>
      </div>
    </div>
  )
}

/**
 * A perda de Sanidade por ver a criatura, pronta para o mestre pedir o teste: abre a bandeja no
 * "Pedir teste" com o teste de Sanidade e a perda preenchidos.
 */
export function HorrorDaCriatura() {
  const { dados, mudarDados, ficha } = useCoc()
  const { data: campanha } = useCampanha(ficha.campaignId)
  const mestre = campanha?.role === 'gm'
  const perda = dados.creature.sanityLoss.trim()
  const valida = perdaDeSanidadeValida(perda)
  return (
    <div className="flex flex-col gap-2">
      <div className="coc-horror">
        <span className="lb">
          Perda de SAN ao ver
          <DicaInfo texto="Como no livro: sucesso/fracasso (0/1d6). Vazio: não causa." />
        </span>
        <CampoDeTexto
          className="num"
          rotulo="Perda de Sanidade ao ver"
          placeholder="0/1d6"
          valor={dados.creature.sanityLoss}
          maxLength={40}
          aria-invalid={(!!perda && !valida) || undefined}
          aoMudar={(sanityLoss) => mudarDados({ creature: { sanityLoss } })}
        />
        {mestre && (
          <button
            type="button"
            className="coc-botao"
            disabled={!valida}
            title="Abre a bandeja com o pedido de teste de Sanidade e esta perda"
            onClick={() => {
              useBandeja.getState().prepararPedido(ficha.campaignId, { perdaDeSanidade: perda })
              avisar('Na bandeja: escolha quem rola e peça o teste.')
            }}
          >
            <Brain aria-hidden="true" size={14} strokeWidth={1.8} /> PEDIR TESTE DE SAN
          </button>
        )}
      </div>
    </div>
  )
}

/** As anotações da ficha simplificada (descrição, táticas, o que o mestre quiser colar). */
export function AnotacoesDaCriatura() {
  const { ficha, mudarNotas } = useCoc()
  const anotacoes = typeof ficha.notes.text === 'string' ? ficha.notes.text : ''
  return (
    <div className="pa-painel fx-anot">
      <TextoLongo
        className="fx-anot-txt"
        rotulo="Anotações"
        placeholder="Aparência, táticas, poderes especiais, o que colar do cenário..."
        valor={anotacoes}
        aoMudar={(text) => mudarNotas({ text })}
      />
    </div>
  )
}
