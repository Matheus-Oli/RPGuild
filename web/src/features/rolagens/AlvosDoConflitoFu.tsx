import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Escolha } from '@/components/comum/Escolha'
import { defense, magicDefense } from '@/features/fichas/sistemas/fu/regras'
import { lerDados } from '@/features/fichas/sistemas/fu/dados'
import { chaveDaCampanha, type DetalheDaCampanha } from '@/lib/api/campanhas'
import { consultaDaFicha, useFichas } from '@/lib/api/fichas'
import { isApiError } from '@/lib/api/problem'
import { trocarAlvosDoConflito, type AlvoDoConflito } from '@/lib/api/rolagens'

const MAXIMO_DE_ALVOS = 20

const lerDefesa = (texto: string) => {
  const n = Number.parseInt(texto, 10)
  return n >= 0 && n <= 99 ? n : undefined
}

/**
 * Fabula Ultima, só o mestre: os alvos do conflito (nome, Defense, Magic Defense opcional e se ficam
 * escondidas). Os jogadores escolhem o alvo ao atacar pela ficha, e o servidor compara o Accuracy
 * Check com a Defense dele; escondida, eles só veem "acertou" ou "errou". A lista vale até o mestre
 * limpar (fim do conflito).
 */
export function AlvosDoConflitoFu({ campanha }: { campanha: DetalheDaCampanha }) {
  const queryClient = useQueryClient()
  const alvos = campanha.tray?.targets ?? []
  const [nome, setNome] = useState('')
  const [defesa, setDefesa] = useState('')
  const [magica, setMagica] = useState('')
  const [escondida, setEscondida] = useState(true)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  // O alvo pode ser uma ficha da campanha: nome e defesas vêm dela, e os efeitos chegam a ela.
  const fichas = useFichas(campanha.id).data ?? []
  const [fichaId, setFichaId] = useState('')
  const nomeDaFicha = (id: string | null | undefined) => fichas.find((f) => f.id === id)?.name
  const escolherFicha = async (id: string) => {
    setFichaId(id)
    if (!id) return
    try {
      const f = await queryClient.fetchQuery(consultaDaFicha(id))
      if (f.data.system !== 'fu') return
      const d = lerDados(f.data)
      setNome(f.name.slice(0, 80))
      setDefesa(String(defense(d)))
      setMagica(String(magicDefense(d)))
    } catch {
      setErro('Não foi possível ler a ficha. Digite os números.')
    }
  }

  const salvar = async (lista: AlvoDoConflito[]) => {
    setErro('')
    setSalvando(true)
    try {
      const { targets } = await trocarAlvosDoConflito(
        campanha.id,
        lista.map((a) => ({
          ...(a.id ? { id: a.id } : {}),
          name: a.name,
          defense: a.defense ?? 0,
          magicDefense: a.magicDefense,
          hidden: a.hidden,
          characterId: a.characterId ?? null,
        })),
      )
      queryClient.setQueryData<DetalheDaCampanha>(chaveDaCampanha(campanha.id), (c) =>
        c?.tray ? { ...c, tray: { ...c.tray, targets } } : c,
      )
      return true
    } catch (e) {
      setErro(
        isApiError(e)
          ? (e.problem.detail ?? 'Não foi possível salvar os alvos.')
          : 'Não foi possível salvar os alvos. Confira a conexão e tente de novo.',
      )
      return false
    } finally {
      setSalvando(false)
    }
  }

  const def = lerDefesa(defesa)
  const pronto = !!nome.trim() && def != null && alvos.length < MAXIMO_DE_ALVOS

  const adicionar = async () => {
    if (!pronto) return
    const ok = await salvar([
      ...alvos,
      {
        id: '',
        name: nome.trim(),
        defense: def,
        magicDefense: lerDefesa(magica) ?? null,
        hidden: escondida,
        characterId: fichaId || null,
      },
    ])
    if (ok) {
      setFichaId('')
      setNome('')
      setDefesa('')
      setMagica('')
    }
  }

  return (
    <div className="bj-bloco" aria-label="Alvos do conflito">
      <span className="lb">Alvos do conflito</span>
      <p className="bj-vazio">
        Os jogadores escolhem um destes alvos ao atacar pela ficha. Com a Defesa escondida, eles só
        veem se acertaram.
      </p>
      {alvos.length > 0 && (
        <ul className="bj-alvos">
          {alvos.map((a) => (
            <li key={a.id} className="bj-alvo">
              <b>{a.name}</b>
              {a.characterId && (
                <span className="fx-pq" title="Os efeitos automáticos chegam a esta ficha">
                  ficha: {nomeDaFicha(a.characterId) ?? 'ligada'}
                </span>
              )}
              <span className="num">
                Def. {a.defense}
                {a.magicDefense != null ? ` · M. Def. ${a.magicDefense}` : ''}
              </span>
              <button
                type="button"
                className="bj-chip"
                aria-pressed={a.hidden}
                title={a.hidden ? 'Os jogadores não veem a Defesa' : 'Os jogadores veem a Defesa'}
                disabled={salvando}
                onClick={() =>
                  void salvar(alvos.map((x) => (x.id === a.id ? { ...x, hidden: !x.hidden } : x)))
                }
              >
                {a.hidden ? 'Escondida' : 'Visível'}
              </button>
              <button
                type="button"
                className="bj-link"
                disabled={salvando}
                aria-label={`Tirar ${a.name}`}
                onClick={() => void salvar(alvos.filter((x) => x.id !== a.id))}
              >
                Tirar
              </button>
            </li>
          ))}
        </ul>
      )}
      {fichas.length > 0 && (
        <Escolha
          rotulo="Ficha do alvo"
          compacta
          vazia="Sem ficha (só nome e Defesa)"
          valor={fichaId}
          opcoes={fichas.map((f) => ({
            valor: f.id,
            rotulo: f.name,
            detalhe: f.isNpc ? 'NPC' : 'Jogador',
          }))}
          aoMudar={(v) => void escolherFicha(v)}
        />
      )}
      <div className="bj-alvo-novo">
        <input
          className="ed"
          aria-label="Nome do alvo"
          placeholder="Nome (ex.: Bandido)"
          maxLength={80}
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
        <input
          className="ed num"
          inputMode="numeric"
          aria-label="Defesa do alvo"
          placeholder="Defesa"
          maxLength={2}
          value={defesa}
          onChange={(e) => setDefesa(e.target.value.replace(/\D/g, ''))}
        />
        <input
          className="ed num"
          inputMode="numeric"
          aria-label="Defesa Mágica do alvo (opcional)"
          placeholder="M. Def."
          maxLength={2}
          value={magica}
          onChange={(e) => setMagica(e.target.value.replace(/\D/g, ''))}
        />
        <button
          type="button"
          className="bj-chip"
          aria-pressed={escondida}
          onClick={() => setEscondida((v) => !v)}
        >
          {escondida ? 'Escondida' : 'Visível'}
        </button>
        <button
          type="button"
          className="bj-chip"
          disabled={!pronto || salvando}
          onClick={() => void adicionar()}
        >
          Adicionar
        </button>
      </div>
      {alvos.length > 0 && (
        <button
          type="button"
          className="bj-link"
          disabled={salvando}
          onClick={() => void salvar([])}
        >
          Limpar (fim do conflito)
        </button>
      )}
      {erro && (
        <p className="bj-erro" role="alert">
          {erro}
        </p>
      )}
    </div>
  )
}
