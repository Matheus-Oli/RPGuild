import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import type { FiltrosDeRolagens } from '@/lib/api/rolagens'

export interface OpcaoDoFiltro {
  id: string
  texto: string
}

interface ModalFiltroRolagensProps {
  aberto: boolean
  onFechar: () => void
  filtros: FiltrosDeRolagens
  onMudar: (filtros: FiltrosDeRolagens) => void
  personagens: OpcaoDoFiltro[]
  /** Só o mestre, em "Todas as rolagens". */
  jogadores: OpcaoDoFiltro[] | null
  /** Os últimos 7 dias valem: é o que a API guarda. */
  dias: { id: string; texto: string }[]
}

function Opcoes({
  rotulo,
  opcoes,
  escolhida,
  onEscolher,
}: {
  rotulo: string
  opcoes: OpcaoDoFiltro[]
  escolhida: string | undefined
  onEscolher: (id: string | undefined) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="rotulo-cartao">{rotulo}</span>
      <div className="flex flex-wrap gap-2">
        {opcoes.length === 0 && <span className="text-[15px] text-muted-foreground">Nenhuma.</span>}
        {opcoes.map((o) => (
          <button
            key={o.id}
            type="button"
            className="rl-op"
            aria-pressed={escolhida === o.id}
            onClick={() => onEscolher(escolhida === o.id ? undefined : o.id)}
          >
            {o.texto}
          </button>
        ))}
      </div>
    </div>
  )
}

/** "Filtrar rolagens": personagem, jogador (mestre), dia, teste e só as livres. */
export function ModalFiltroRolagens({
  aberto,
  onFechar,
  filtros,
  onMudar,
  personagens,
  jogadores,
  dias,
}: ModalFiltroRolagensProps) {
  const mudar = (parcial: Partial<FiltrosDeRolagens>) => onMudar({ ...filtros, ...parcial })
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="rf-titulo" className="max-w-[560px]">
      <AreaDeRolagem>
        <div className="relative flex flex-col">
          <div className="flex items-start justify-between gap-4 px-6 pt-[22px] max-lg:px-[18px]">
            <div className="flex flex-col gap-1">
              <h2 id="rf-titulo" className="m-0 font-cinzel text-2xl leading-[30px] font-bold">
                Filtrar rolagens
              </h2>
              <span className="text-[15px] leading-5 text-muted-foreground">
                Combine personagem, {jogadores ? 'jogador, ' : ''}dia e teste.
              </span>
            </div>
            <FecharModal
              onClick={onFechar}
              className="static flex-none bg-[rgb(var(--papiro-escuro-rgb)/0.45)]"
            />
          </div>
          <div className="flex flex-col gap-[18px] px-6 py-5 max-lg:px-[18px]">
            <Opcoes
              rotulo="PERSONAGEM"
              opcoes={personagens}
              escolhida={filtros.characterId}
              onEscolher={(id) => mudar({ characterId: id, free: id ? undefined : filtros.free })}
            />
            {jogadores && (
              <Opcoes
                rotulo="JOGADOR"
                opcoes={jogadores}
                escolhida={filtros.userId}
                onEscolher={(id) => mudar({ userId: id })}
              />
            )}
            <Opcoes
              rotulo="DIA"
              opcoes={dias}
              escolhida={filtros.date}
              onEscolher={(id) => mudar({ date: id })}
            />
            <div className="flex flex-col gap-2">
              <span className="rotulo-cartao">ROLAGENS LIVRES</span>
              <div>
                <button
                  type="button"
                  className="rl-op"
                  aria-pressed={!!filtros.free}
                  onClick={() =>
                    mudar({ free: filtros.free ? undefined : true, characterId: undefined })
                  }
                >
                  Só as sem ficha
                </button>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label htmlFor="rf-teste" className="rotulo-cartao">
                TESTE
              </label>
              <Entrada
                id="rf-teste"
                type="search"
                autoComplete="off"
                maxLength={120}
                placeholder="Texto do teste, como “Percepção” ou “Ataque”"
                value={filtros.search ?? ''}
                onChange={(e) => mudar({ search: e.target.value || undefined })}
              />
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-[rgb(var(--tinta-rgb)/0.12)] px-6 py-3.5 max-lg:px-[18px]">
            <button type="button" className="lat-mini" onClick={() => onMudar({})}>
              Limpar filtros
            </button>
            <Button type="button" onClick={onFechar}>
              VER ROLAGENS
            </Button>
          </div>
        </div>
      </AreaDeRolagem>
    </Modal>
  )
}
