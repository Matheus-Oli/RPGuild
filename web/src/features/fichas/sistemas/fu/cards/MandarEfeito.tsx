import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { useCampanha } from '@/lib/api/campanhas'
import { mandarEfeito, useAliadosDeAcampamento, type EfeitoParaMandar } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { useEdicao } from '../../../componentes/edicao'
import { textoDoEfeito } from '../efeitosRecebidos'
import { useFu } from '../useFu'

/** Para quem o efeito pode ir: aliados (fichas de jogador), inimigos (alvos ligados a ficha) ou os dois. */
export type QuemRecebe = 'aliado' | 'inimigo' | 'qualquer'

/**
 * Efeitos automáticos (passo D): manda o efeito para a ficha de outra criatura. Os aliados são as
 * fichas dos outros jogadores; os inimigos são os alvos do conflito que o mestre ligou a uma ficha. O
 * efeito vai para a caixa de entrada dela, e o dono aplica.
 */
export function MandarEfeito({
  efeito,
  quem = 'qualquer',
}: {
  efeito: EfeitoParaMandar | null
  quem?: QuemRecebe
}) {
  const { ficha } = useFu()
  const editavel = useEdicao()
  const aliados = useAliadosDeAcampamento(ficha.campaignId, quem !== 'inimigo' && editavel)
  const alvos = useCampanha(ficha.campaignId).data?.tray?.targets ?? []
  const [para, setPara] = useState('')
  const [aviso, setAviso] = useState('')
  const [mandando, setMandando] = useState(false)
  if (!editavel || !efeito) return null
  const opcoes = [
    ...(quem !== 'aliado'
      ? alvos
          .filter((a) => a.characterId && a.characterId !== ficha.id)
          .map((a) => ({ valor: a.characterId!, rotulo: a.name, detalhe: 'alvo do conflito' }))
      : []),
    ...(quem !== 'inimigo'
      ? (aliados.data ?? []).map((a) => ({ valor: a.fichaId, rotulo: a.nome, detalhe: a.donoNome }))
      : []),
  ].filter((o, i, l) => l.findIndex((x) => x.valor === o.valor) === i)
  if (!opcoes.length) return null
  const escolhido = opcoes.find((o) => o.valor === para)

  const mandar = async () => {
    if (!escolhido) return
    setMandando(true)
    try {
      await mandarEfeito(escolhido.valor, efeito)
      setAviso(`Foi para a ficha de ${escolhido.rotulo}: ${textoDoEfeito(efeito)}. O dono aplica.`)
      setPara('')
    } catch (e) {
      setAviso(
        isApiError(e)
          ? (e.problem.detail ?? 'Não foi possível mandar o efeito.')
          : 'Não foi possível mandar o efeito. Confira a conexão e tente de novo.',
      )
    } finally {
      setMandando(false)
    }
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="fx-row">
        <Escolha
          rotulo="Ficha que recebe o efeito"
          compacta
          vazia="Mandar para a ficha de…"
          valor={escolhido ? para : ''}
          opcoes={opcoes}
          aoMudar={setPara}
        />
        <button
          type="button"
          className="fu-botao"
          disabled={!escolhido || mandando}
          onClick={() => void mandar()}
        >
          Mandar
        </button>
      </div>
      {aviso && (
        <p className="fu-uso m-0" role="status">
          {aviso}
        </p>
      )}
    </div>
  )
}

/** Um dano já rolado que vai para a ficha de um alvo do conflito ligado a ela. */
export interface DanoParaMandar {
  fichaId: string
  nome: string
  efeito: EfeitoParaMandar
}

/** Depois de acertar um alvo ligado a uma ficha: o botão que manda o dano (o dono aplica a afinidade). */
export function BotoesDeMandarDano({ lista }: { lista: DanoParaMandar[] }) {
  const editavel = useEdicao()
  const [feitos, setFeitos] = useState<Record<string, string>>({})
  if (!editavel || !lista.length) return null
  const mandar = async (x: DanoParaMandar) => {
    try {
      await mandarEfeito(x.fichaId, x.efeito)
      setFeitos((f) => ({ ...f, [x.fichaId]: `Foi para a ficha de ${x.nome}.` }))
    } catch (e) {
      setFeitos((f) => ({
        ...f,
        [x.fichaId]: isApiError(e)
          ? (e.problem.detail ?? 'Não foi possível mandar.')
          : 'Não foi possível mandar. Confira a conexão.',
      }))
    }
  }
  return (
    <div className="fx-row">
      {lista.map((x) =>
        feitos[x.fichaId] ? (
          <span key={x.fichaId} className="fx-pq">
            {feitos[x.fichaId]}
          </span>
        ) : (
          <button key={x.fichaId} type="button" className="fu-botao" onClick={() => void mandar(x)}>
            Mandar {textoDoEfeito(x.efeito)} para {x.nome}
          </button>
        ),
      )}
    </div>
  )
}
