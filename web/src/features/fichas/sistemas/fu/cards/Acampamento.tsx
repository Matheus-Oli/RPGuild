import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { darBeneficioDeAcampamento, useAliadosDeAcampamento } from '@/lib/api/fichas'
import { CampoDeTexto } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover } from '../../../componentes/ListaEditavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import { useRegraDoFu } from '../atlas/useRegras'
import { slTotal } from '../motor'
import {
  aindaPodeFazer,
  atividadeDoCatalogo,
  ATIVIDADES,
  atividadesPorDescanso,
  limiteDeAtividades,
  usaAcampamento,
  type AtividadeDeAcampamento,
} from '../natural/acampamento'
import { saborDoD6 } from '../natural/iguarias'
import { recuperar } from '../regras'
import { REGRA_FU } from '../regrasDaMesa'
import { useFu } from '../useFu'

const EU = 'eu'

/** O card das Atividades de Acampamento (Atlas Natural Fantasy, regra opcional da mesa). */
export function Acampamento() {
  const { dados, mudarDados, ficha, naCriacao } = useFu()
  const editavel = useEdicao()
  const regra = useRegraDoFu(REGRA_FU.campActivities)
  const { rolar, podeRolar } = useRolarNaFicha()
  const [alvo, setAlvo] = useState(EU)
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const liga = usaAcampamento(regra, dados)
  const aliados = useAliadosDeAcampamento(ficha.campaignId, liga && editavel && !naCriacao)
  const conhecidas = dados.camp.chosen
  const limite = limiteDeAtividades(dados)

  if (!liga)
    return (
      <p className="fx-pq m-0">
        As Atividades de Acampamento são uma regra opcional do Atlas Natural Fantasy. O mestre liga
        em Regras da mesa (ou a ficha tem a Peculiaridade Big Bro).
      </p>
    )

  const rolarD6 = async (label: string, quantos = 1) => {
    const r = await rolar({
      categoria: 'other',
      key: 'camp',
      label,
      formula: `${quantos}d6`,
      usaD20: false,
    })
    if (!r) return null
    const valores = r.results.flatMap((t) => t.dice?.map((x) => x.value) ?? [])
    return { total: r.total ?? 0, valores }
  }

  /** O benefício que fica ativo na ficha de quem recebe. */
  const guardarEmMim = (a: AtividadeDeAcampamento, note: string) =>
    mudarDados((d) => ({
      camp: {
        active: [
          ...d.camp.active,
          { id: novoId(), activity: a.id, from: '', note, used: false },
        ].slice(0, 40),
      },
    }))
  const contar = () => mudarDados((d) => ({ camp: { done: d.camp.done + 1 } }))

  /** Faz a atividade: o efeito que a ficha sabe aplicar entra na hora; o resto vira benefício ativo. */
  const fazer = async (a: AtividadeDeAcampamento) => {
    if (!aindaPodeFazer(dados)) return setAviso('Já fez as atividades deste descanso.')
    setOcupado(true)
    try {
      let nota = ''
      const noAliado = alvo !== EU && a.alvo !== 'self'
      if (a.rolagem === 'harvest') {
        const r = await rolarD6('Colheita (Harvest)')
        if (!r) return
        const n = r.total === 1 ? 0 : r.total === 2 ? 2 : 3
        nota =
          r.total === 1
            ? 'd6 = 1: S-socorro! No fim do descanso, o grupo enfrenta um conflito fácil.'
            : r.total === 6
              ? 'd6 = 6: 3 ingredientes de sabores à escolha do alvo.'
              : `d6 = ${r.total}: ${n} ingredientes de sabores aleatórios.`
        if (!noAliado && n > 0 && slTotal(dados, 'cooking') > 0) {
          const sabores = await rolarD6('Sabores da Colheita', n)
          if (sabores)
            mudarDados((d) => ({
              recipes: {
                ingredients: [
                  ...d.recipes.ingredients,
                  ...sabores.valores.slice(0, n).map((v) => ({
                    id: novoId(),
                    name: 'Ingrediente da Colheita',
                    flavor: r.total === 6 ? null : saborDoD6(v),
                  })),
                ].slice(0, 80),
              },
            }))
        }
      } else if (a.rolagem === 'exploration') {
        const r = await rolarD6('Exploração (Exploration)')
        if (!r) return
        nota =
          r.total === 1
            ? 'd6 = 1: você recupera só metade do PV e PM neste descanso.'
            : r.total === 2
              ? 'd6 = 2: o alvo recupera 2 IP.'
              : r.total === 6
                ? `d6 = 6: o alvo recupera 3 IP e você acha ${50 * dados.level} zenit.`
                : `d6 = ${r.total}: o alvo recupera 3 IP.`
        if (!noAliado) {
          const ip = r.total === 1 ? 0 : r.total === 2 ? 2 : 3
          mudarDados((d) => ({
            ...(ip ? recuperar(d, 'ip', ip) : {}),
            ...(r.total === 6
              ? { inventory: { zenit: Math.min(99999999, d.inventory.zenit + 50 * d.level) } }
              : {}),
          }))
        }
      } else if (a.id === 'all-nighter') {
        nota = '+3 de progresso em um Project à sua escolha (some na lista de Projects).'
      }

      if (noAliado) {
        const quem = aliados.data?.find((x) => x.fichaId === alvo)
        await darBeneficioDeAcampamento(alvo, {
          activity: a.id,
          from: ficha.name,
          note: nota,
        })
        setAviso(`${a.nome}: benefício enviado a ${quem?.nome ?? 'o aliado'}.`)
      } else {
        if (a.fica || nota) guardarEmMim(a, nota)
        setAviso(`${a.nome}: ${nota || a.resumo}`)
      }
      contar()
    } catch {
      setAviso('Não deu para enviar o benefício ao aliado.')
    } finally {
      setOcupado(false)
    }
  }

  const alvos = [
    { valor: EU, rotulo: 'Eu' },
    ...(aliados.data ?? []).map((x) => ({
      valor: x.fichaId,
      rotulo: x.nome,
      detalhe: x.donoNome,
    })),
  ]
  const mudarAtivo = (id: string, m: { used?: boolean; note?: string }) =>
    mudarDados((d) => ({
      camp: { active: d.camp.active.map((x) => (x.id === id ? { ...x, ...m } : x)) },
    }))

  return (
    <div className="flex flex-col gap-1.5">
      <p className="fx-pq m-0">
        Atividades feitas neste descanso: {dados.camp.done} / {atividadesPorDescanso(dados)}.
        Conhece {conhecidas.length} de {limite}.
      </p>

      <h4 className="fu-heroicas-titulo">Minhas atividades</h4>
      {conhecidas.length === 0 && (
        <p className="fx-pq m-0">Escolha as atividades que o personagem sabe.</p>
      )}
      <ul className="fu-skills">
        {conhecidas.map((id) => {
          const a = atividadeDoCatalogo(id)
          if (!a) return null
          return (
            <li key={id} className="fu-skill flex-wrap">
              <span className="fu-skill-nome">
                {a.nome}
                <DicaInfo texto={a.resumo} />
              </span>
              {editavel && (
                <>
                  <button
                    type="button"
                    className="fu-botao"
                    disabled={ocupado || !aindaPodeFazer(dados) || (!podeRolar && !!a.rolagem)}
                    onClick={() => void fazer(a)}
                  >
                    Fazer
                  </button>
                  <BotaoRemover
                    nome={a.nome}
                    onClick={() =>
                      mudarDados((d) => ({
                        camp: { chosen: d.camp.chosen.filter((x) => x !== id) },
                      }))
                    }
                  />
                </>
              )}
              <span className="fx-pq w-full">{a.resumo}</span>
            </li>
          )
        })}
      </ul>
      {editavel && conhecidas.length < limite && (
        <Escolha
          rotulo="Aprender atividade"
          acao
          compacta
          placeholder="Escolher atividade…"
          valor=""
          opcoes={ATIVIDADES.map((a) => ({
            valor: a.id,
            rotulo: a.nome,
            desligada: conhecidas.includes(a.id),
          }))}
          aoMudar={(v) => mudarDados((d) => ({ camp: { chosen: [...d.camp.chosen, v] } }))}
        />
      )}
      {editavel && (
        <Escolha
          rotulo="Alvo da atividade"
          formato="lista"
          compacta
          placeholder="Alvo…"
          valor={alvo}
          opcoes={alvos}
          aoMudar={(v) => setAlvo(v || EU)}
        />
      )}
      {aviso && <p className="fx-pq m-0">{aviso}</p>}

      <h4 className="fu-heroicas-titulo">
        Benefícios ativos
        <DicaInfo texto="Valem até o próximo descanso (Descansar limpa a lista). Marque como usado quando gastar." />
      </h4>
      {dados.camp.active.length === 0 && <p className="fx-pq m-0">Nenhum benefício ativo.</p>}
      <ul className="fu-skills">
        {dados.camp.active.map((b) => {
          const a = atividadeDoCatalogo(b.activity)
          return (
            <li key={b.id} className="fu-skill flex-wrap">
              <input
                type="checkbox"
                aria-label={`${a?.nome ?? b.activity} usado`}
                checked={b.used}
                disabled={!editavel}
                onChange={(e) => mudarAtivo(b.id, { used: e.target.checked })}
              />
              <span className="fu-skill-nome" style={b.used ? { opacity: 0.55 } : undefined}>
                {a?.nome ?? b.activity}
                {b.from ? ` (de ${b.from})` : ''}
                {a && <DicaInfo texto={a.resumo} />}
              </span>
              {b.note && <span className="fx-pq">{b.note}</span>}
              {editavel && (
                <>
                  <CampoDeTexto
                    className="fu-skill-livre"
                    rotulo="Anotação do benefício"
                    placeholder="Anotação (ex.: o feitiço escolhido)"
                    valor={b.note}
                    maxLength={200}
                    aoMudar={(note) => mudarAtivo(b.id, { note })}
                  />
                  <BotaoRemover
                    nome={a?.nome ?? 'benefício'}
                    onClick={() =>
                      mudarDados((d) => ({
                        camp: { active: d.camp.active.filter((x) => x.id !== b.id) },
                      }))
                    }
                  />
                </>
              )}
            </li>
          )
        })}
      </ul>
      {slTotal(dados, 'cooking') === 0 && conhecidas.includes('harvest') && (
        <p className="fx-pq m-0">
          Colheita só rende ingredientes a um personagem da classe Gourmet.
        </p>
      )}
    </div>
  )
}
