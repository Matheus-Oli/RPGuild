import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Entrada } from '@/components/comum/Campos'
import { Button } from '@/components/ui/button'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFichas } from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarVeiculo,
  atualizarNoPorto,
  criarVeiculo,
  editarVeiculo,
  MAXIMO_DE_VEICULOS,
  mudarModoDoVeiculo,
  useVeiculos,
  type VeiculoDeGrupo,
} from '@/lib/api/veiculos'
import { avisar } from '@/lib/avisos'
import { FichaDeNpc } from '../../fichas/sistemas/fu/npc/FichaDeNpc'
import { GLADSHEIMR } from '../../fichas/sistemas/fu/npc/gladsheimr'
import { npcVazio, PERFIL_DO_VEICULO, type DadosDoNpc } from '../../fichas/sistemas/fu/npc/modelo'
import {
  estadoDoVeiculo,
  npcDoVeiculo,
  tripulacaoDoVeiculo,
} from '../../fichas/sistemas/fu/npc/veiculoDeGrupo'
import { ModalConfirmar } from './ModalConfirmar'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

const tentar = async (f: () => Promise<unknown>, ok?: string) => {
  try {
    await f()
    if (ok) avisar(ok)
  } catch (e) {
    avisar(mensagemDoErro(e), 'erro')
  }
}

function CartaoDoVeiculo({
  campanhaId,
  v,
  mestre,
  nomes,
}: {
  campanhaId: string
  v: VeiculoDeGrupo
  mestre: boolean
  nomes: Record<string, string>
}) {
  const [editando, setEditando] = useState(false)
  const [rascunho, setRascunho] = useState<DadosDoNpc>(() => npcDoVeiculo(v))
  const [apagando, setApagando] = useState(false)
  const e = estadoDoVeiculo(v)
  const equipe = tripulacaoDoVeiculo(v)
  return (
    <li className="flex flex-col gap-1.5 rounded border border-border p-2">
      <div className="flex flex-wrap items-center gap-2">
        <strong>{v.name || 'Veículo sem nome'}</strong>
        <span className="fx-pq num">nível {e.npc.level}</span>
        {e.ativo && <span className="fx-pq">modo veículo ligado</span>}
        {e.ativo && (
          <span className="fx-pq num">
            PV {e.hp}/{e.hpMax}
            {e.emCrise ? ' (crise)' : ''} · PM {e.mp}/{e.mpMax}
            {e.rendido ? ' · rendido' : ''}
          </span>
        )}
      </div>
      {e.ativo && (
        <span className="fx-pq">
          Tripulação ({equipe.length}):{' '}
          {equipe.length
            ? equipe
                .map(
                  (id) =>
                    `${nomes[id] ?? 'ficha'}${v.battle.crew?.[id] === 'solo' ? ' (individual)' : ''}`,
                )
                .join(', ')
            : 'ninguém ainda — cada jogador marca na própria ficha (card Atlas Techno Fantasy).'}
        </span>
      )}
      <FichaDeNpc dados={e.npc} aoMudar={() => {}} editavel={false} perfil={PERFIL_DO_VEICULO} />
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="linha" onClick={() => setEditando(!editando)}>
          {editando ? 'FECHAR EDIÇÃO' : 'EDITAR'}
        </Button>
        {mestre && (
          <>
            <Button
              type="button"
              size="linha"
              onClick={() =>
                void tentar(() => atualizarNoPorto(campanhaId, v.id), 'Nível atualizado no porto.')
              }
            >
              ATUALIZAR NO PORTO
            </Button>
            <Button
              type="button"
              size="linha"
              onClick={() => void tentar(() => mudarModoDoVeiculo(campanhaId, v.id, !e.ativo))}
            >
              {e.ativo ? 'DESLIGAR MODO VEÍCULO' : 'LIGAR MODO VEÍCULO'}
            </Button>
            <Button type="button" size="linha" onClick={() => setApagando(true)}>
              APAGAR
            </Button>
          </>
        )}
      </div>
      {editando && (
        <div className="flex flex-col gap-2">
          <FichaDeNpc
            dados={rascunho}
            aoMudar={setRascunho}
            editavel
            perfil={PERFIL_DO_VEICULO}
            semNivel
          />
          <Button
            type="button"
            size="linha"
            className="self-start"
            onClick={() =>
              void tentar(
                () =>
                  editarVeiculo(campanhaId, v.id, rascunho.name || v.name, {
                    ...rascunho,
                    level: e.npc.level,
                  }),
                'Veículo salvo.',
              ).then(() => setEditando(false))
            }
          >
            SALVAR
          </Button>
        </div>
      )}
      <ModalConfirmar
        aberto={apagando}
        titulo="Apagar o veículo?"
        texto={`${v.name || 'O veículo'} sai da campanha e a tripulação some junto.`}
        rotulo="APAGAR VEÍCULO"
        onConfirmar={async () => {
          await apagarVeiculo(campanhaId, v.id)
          setApagando(false)
        }}
        onFechar={() => setApagando(false)}
      />
    </li>
  )
}

/**
 * Fabula Ultima: os Veículos de Grupo da campanha (Atlas Techno Fantasy, p. 66–69). Qualquer jogador
 * e o mestre criam e editam; o mestre atualiza o nível no porto, liga o modo veículo e apaga.
 */
export function SecaoVeiculos({
  detalhe,
  aberta,
  onAlternar,
}: {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}) {
  const mestre = detalhe.role === 'gm'
  const veiculos = useVeiculos(detalhe.id)
  const fichas = useFichas(detalhe.id)
  const [nome, setNome] = useState('')
  const lista = veiculos.data ?? []
  const nomes = Object.fromEntries((fichas.data ?? []).map((f) => [f.id, f.name]))
  const criar = (modelo: 'vazio' | 'gladsheimr') => {
    const base = modelo === 'gladsheimr' ? GLADSHEIMR : npcVazio(nome)
    const titulo = (nome.trim() || base.name || 'Veículo do grupo').slice(0, 80)
    void tentar(
      () => criarVeiculo(detalhe.id, titulo, { ...base, name: titulo }),
      'Veículo criado no nível do grupo.',
    ).then(() => setNome(''))
  }
  return (
    <Secao
      id="veiculos"
      titulo="Veículos de Grupo"
      aberta={aberta}
      onAlternar={onAlternar}
      info={lista.length ? lista.length : undefined}
    >
      {veiculos.isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {veiculos.isError && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar os veículos.{' '}
          <button type="button" className="bj-link" onClick={() => void veiculos.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {veiculos.isSuccess && !lista.length && (
        <p className="m-0 text-muted-foreground">
          Nenhum veículo de grupo. Qualquer um pode criar o da mesa; ele nasce como um construto
          soldado no maior nível do grupo.
        </p>
      )}
      {lista.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {lista.map((v) => (
            <CartaoDoVeiculo
              key={v.id}
              campanhaId={detalhe.id}
              v={v}
              mestre={mestre}
              nomes={nomes}
            />
          ))}
        </ul>
      )}
      {lista.length < MAXIMO_DE_VEICULOS && (
        <div className="flex flex-wrap items-center gap-2">
          <Entrada
            aria-label="Nome do novo veículo"
            className="w-56"
            placeholder="Nome do veículo"
            maxLength={80}
            value={nome}
            onChange={(e) => setNome(e.target.value)}
          />
          <Button type="button" size="linha" onClick={() => criar('vazio')}>
            <Plus aria-hidden="true" size={15} strokeWidth={1.8} />
            NOVO VEÍCULO
          </Button>
          <Button type="button" size="linha" onClick={() => criar('gladsheimr')}>
            CRIAR O GLADSHEIMR
          </Button>
        </div>
      )}
    </Secao>
  )
}
