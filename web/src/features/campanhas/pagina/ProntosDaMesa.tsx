import { Check, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { DisponibilidadeDoPronto } from '@/features/fichas/prontos/DisponibilidadeDoPronto'
import { ModalDevolver } from '@/features/fichas/prontos/ModalDevolver'
import { useAcoesDoPronto } from '@/features/fichas/prontos/useAcoesDoPronto'
import { definicaoDoSistema } from '@/features/fichas/sistemas/registro'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import type { PersonagemPronto } from '@/lib/api/fichas'
import { iniciais } from '@/lib/pessoas'
import { cn } from '@/lib/utils'

interface ProntosDaMesaProps {
  campanha: DetalheDaCampanha
  meuId: string | undefined
  /** Todos os que a pessoa vê (para saber se o jogador já tem um). */
  todos: PersonagemPronto[]
  /** Os que passam pelo filtro. */
  visiveis: PersonagemPronto[]
  /** O mestre: abre a criação. */
  aoCriar?: () => void
}

/**
 * Os personagens prontos em cartões. O mestre liga, escolhe quem vê e pega de volta ("Para os
 * jogadores"); o jogador abre para ver e escolhe ("Prontas para usar").
 */
export function ProntosDaMesa({ campanha, meuId, todos, visiveis, aoCriar }: ProntosDaMesaProps) {
  const jaTenho = todos.some((p) => p.takenBy?.userId === meuId)
  const { ligarVarios, ocupado } = useAcoesDoPronto(campanha.id)
  /** Os marcados para liberar juntos; `null` fora da seleção. */
  const [marcados, setMarcados] = useState<string[] | null>(null)
  // Os que já têm jogador ficam de fora: não há o que liberar.
  const livres = visiveis.filter((p) => !p.takenBy)
  const ligados = livres.filter((p) => p.available).length
  const escolhidos = livres.filter((p) => marcados?.includes(p.id)).map((p) => p.id)
  const aplicar = async (ids: string[], ligar: boolean) => {
    if (await ligarVarios(ids, ligar)) setMarcados(null)
  }

  return (
    <>
      {campanha.role === 'gm' && livres.length > 1 && (
        <div className="pp-barra" role="group" aria-label="Liberar várias fichas">
          <span className="pp-dono" aria-live="polite">
            {marcados
              ? `${escolhidos.length} de ${livres.length} selecionadas`
              : `${ligados} de ${livres.length} liberadas`}
          </span>
          {marcados ? (
            <>
              <Button type="button" size="linha" onClick={() => setMarcados(null)}>
                CANCELAR
              </Button>
              <Button
                type="button"
                size="linha"
                disabled={ocupado || !escolhidos.length}
                onClick={() => void aplicar(escolhidos, false)}
              >
                DESLIGAR
              </Button>
              <Button
                type="button"
                size="linha"
                disabled={ocupado || !escolhidos.length}
                onClick={() => void aplicar(escolhidos, true)}
              >
                LIBERAR
              </Button>
            </>
          ) : (
            <>
              <Button type="button" size="linha" onClick={() => setMarcados([])}>
                SELECIONAR
              </Button>
              <Button
                type="button"
                size="linha"
                disabled={ocupado}
                onClick={() =>
                  void aplicar(
                    livres.map((p) => p.id),
                    ligados < livres.length,
                  )
                }
              >
                {ligados < livres.length ? 'LIBERAR TODAS' : 'DESLIGAR TODAS'}
              </Button>
            </>
          )}
        </div>
      )}
      <div className="pp-lista">
        {visiveis.map((p) => (
          <Cartao
            key={p.id}
            campanha={campanha}
            pronto={p}
            meuId={meuId}
            jaTenho={jaTenho}
            marcado={marcados && !p.takenBy ? marcados.includes(p.id) : undefined}
            aoMarcar={() =>
              setMarcados(
                (m) => m && (m.includes(p.id) ? m.filter((id) => id !== p.id) : [...m, p.id]),
              )
            }
          />
        ))}
        {!marcados && aoCriar && (
          <button type="button" className="fx-novo" aria-haspopup="dialog" onClick={aoCriar}>
            <span className="fx-novo-ico">
              <Plus aria-hidden="true" size={22} strokeWidth={1.6} />
            </span>
            <span className="text-left leading-[22px]">
              <b>Novo personagem pronto</b>
              <br />
              <span className="text-[15px] text-muted-foreground">Para um jogador usar</span>
            </span>
          </button>
        )}
      </div>
    </>
  )
}

function Cartao({
  campanha,
  pronto: p,
  meuId,
  jaTenho,
  marcado,
  aoMarcar,
}: {
  campanha: DetalheDaCampanha
  pronto: PersonagemPronto
  meuId: string | undefined
  jaTenho: boolean
  /** Na seleção do mestre, se está marcado; fora dela, `undefined`. */
  marcado?: boolean
  aoMarcar: () => void
}) {
  const mestre = campanha.role === 'gm'
  const navigate = useNavigate()
  const { usar, ocupado } = useAcoesDoPronto(campanha.id)
  const [pegando, setPegando] = useState(false)
  const def = definicaoDoSistema(campanha.system.slug)
  const resumo = def?.resumo(def.lerDados(p.summary))
  const link = `/campanhas/${campanha.id}/fichas/${p.id}`
  const minha = p.takenBy?.userId === meuId
  // O jogador só abre a que está livre ou a que é dele; o mestre abre todas.
  const abre = mestre || !p.takenBy || minha

  const quem = (
    <>
      <span aria-hidden="true" className="fx-av">
        {p.portraitUrl ? (
          <img src={p.portraitUrl} alt="" className="size-full object-cover" />
        ) : (
          iniciais(p.name)
        )}
      </span>
      <span className="pp-nome">
        <b>{p.name}</b>
        {resumo && <span>{resumo}</span>}
      </span>
    </>
  )

  if (marcado !== undefined)
    return (
      <button
        type="button"
        role="checkbox"
        aria-checked={marcado}
        className="pp-card pp-marcar"
        onClick={aoMarcar}
      >
        <span className="pp-quem">{quem}</span>
        <span className="pp-caixa" aria-hidden="true">
          {marcado && <Check size={16} strokeWidth={2.5} />}
        </span>
        <span className="pp-estado">{p.available ? 'Liberada' : 'Desligada'}</span>
      </button>
    )

  return (
    <article className={cn('pp-card', p.takenBy && !minha && 'escolhida')} aria-label={p.name}>
      {abre ? (
        <Link to={link} className="pp-quem">
          {quem}
        </Link>
      ) : (
        <div className="pp-quem">{quem}</div>
      )}
      {p.takenBy ? (
        <div className="pp-pe">
          <span className="pp-dono">
            Escolhida por <b>{minha ? 'você' : p.takenBy.name}</b>
          </span>
          {mestre && (
            <>
              <Button type="button" size="linha" onClick={() => setPegando(true)}>
                PEGAR DE VOLTA
              </Button>
              <ModalDevolver
                campanhaId={campanha.id}
                ficha={p}
                jogador={p.takenBy.name}
                aberto={pegando}
                onFechar={() => setPegando(false)}
              />
            </>
          )}
        </div>
      ) : mestre ? (
        <DisponibilidadeDoPronto campanhaId={campanha.id} pronto={p} />
      ) : (
        <div className="pp-pe">
          {jaTenho && <span className="pp-dono">Devolva a sua atual para usar esta.</span>}
          <Button asChild size="linha">
            <Link to={link}>VER</Link>
          </Button>
          {!jaTenho && (
            <Button
              type="button"
              size="linha"
              disabled={ocupado}
              onClick={() =>
                void usar(p.id, p.name).then((deu) => (deu ? navigate(link) : undefined))
              }
            >
              USAR ESTA FICHA
            </Button>
          )}
        </div>
      )}
    </article>
  )
}
