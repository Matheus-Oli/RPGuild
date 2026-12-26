import { useQueries, useQueryClient } from '@tanstack/react-query'
import { Heart, Shield, Swords } from 'lucide-react'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Avatar } from '@/components/comum/Avatar'
import { LinkDaPessoa } from '@/components/comum/LinkDaPessoa'
import { aplicarRemendo } from '@/features/fichas/remendo'
import type { DetalheDaCampanha, Membro } from '@/lib/api/campanhas'
import {
  chaveDaFicha,
  consultaDaFicha,
  remendarFicha,
  type Ficha,
  type FichaDaLista,
} from '@/lib/api/fichas'
import { mensagemDoErro } from '@/lib/api/formulario'
import { avisar } from '@/lib/avisos'
import { cn } from '@/lib/utils'
import { Abas, CampoDeBusca } from '../pagina/Abas'
import { fichaMaisRecente, useResumoDaFicha } from '../pagina/resumoDaFicha'
import { semAcento } from '../regras'
import { contaDoMestre } from './contaDoMestre'

type Aba = 'jogadores' | 'npcs'

/** Com mais NPCs que isto, aparece a busca. */
const NPCS_SEM_BUSCA = 8

/**
 * O painel do mestre: o grupo todo (e os NPCs, na outra aba) com PV, defesa e condições. Clicar num
 * personagem abre curar e dano ali mesmo.
 */
export function GrupoNaSessao({
  campanha,
  membros,
  fichas,
  aoAbrirFicha,
}: {
  campanha: DetalheDaCampanha
  membros: Membro[]
  fichas: FichaDaLista[]
  aoAbrirFicha: (id: string) => void
}) {
  const [aba, setAba] = useState<Aba>('jogadores')
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [busca, setBusca] = useState('')

  const jogadores = membros.filter((m) => m.role === 'player')
  const npcs = fichas.filter((f) => f.isNpc && !f.isReady)
  const linhas: { chave: string; ficha?: FichaDaLista; membro?: Membro }[] =
    aba === 'jogadores'
      ? jogadores.map((m) => ({
          chave: m.userId,
          ficha: fichaMaisRecente(fichas, m.userId),
          membro: m,
        }))
      : npcs
          .filter((f) => semAcento(f.name).includes(semAcento(busca)))
          .map((ficha) => ({ chave: ficha.id, ficha }))

  const ids = linhas.flatMap((l) => l.ficha?.id ?? [])
  const abertas = useQueries({
    queries: ids.map(consultaDaFicha),
    combine: (resultados) => resultados.map((r) => r.data),
  })

  return (
    <>
      <div className="ss-grupo-abas">
        <Abas
          rotulo="Quem mostrar"
          abas={[
            { id: 'jogadores', rotulo: 'Jogadores', contagem: jogadores.length },
            { id: 'npcs', rotulo: 'NPCs', contagem: npcs.length },
          ]}
          atual={aba}
          onTrocar={setAba}
        />
        {aba === 'npcs' && npcs.length > NPCS_SEM_BUSCA && (
          <CampoDeBusca
            id="ss-busca-npc"
            rotulo="Buscar um NPC"
            placeholder="Buscar um NPC"
            valor={busca}
            onMudar={setBusca}
            className="min-w-0"
          />
        )}
      </div>
      <AreaDeRolagem rotulo={aba === 'jogadores' ? 'Jogadores' : 'NPCs'}>
        <ul className="ss-grupo">
          {linhas.map(({ chave, ficha, membro }) => (
            <Personagem
              key={chave}
              campanha={campanha}
              membro={membro}
              daLista={ficha}
              ficha={ficha && abertas[ids.indexOf(ficha.id)]}
              aberto={escolhido === chave}
              aoEscolher={() => setEscolhido((e) => (e === chave ? null : chave))}
              aoAbrirFicha={aoAbrirFicha}
            />
          ))}
        </ul>
        {linhas.length === 0 && (
          <p className="ss-aviso">
            {aba === 'jogadores'
              ? 'Ninguém na mesa ainda.'
              : busca
                ? 'Nenhum NPC com esse nome.'
                : 'Esta campanha ainda não tem NPCs.'}
          </p>
        )}
      </AreaDeRolagem>
    </>
  )
}

function Personagem({
  campanha,
  membro,
  daLista,
  ficha,
  aberto,
  aoEscolher,
  aoAbrirFicha,
}: {
  campanha: DetalheDaCampanha
  membro?: Membro
  daLista?: FichaDaLista
  ficha?: Ficha
  aberto: boolean
  aoEscolher: () => void
  aoAbrirFicha: (id: string) => void
}) {
  const sistema = campanha.system.slug
  const resumo = useResumoDaFicha(ficha, sistema)

  if (!daLista)
    return (
      <li className="ss-pers">
        <div className="ss-pers-topo">
          <LinkDaPessoa foto nick={membro!.nick}>
            <Avatar nome={membro!.name} url={membro!.avatarUrl} className="size-11" />
          </LinkDaPessoa>
          <span className="ss-pers-nome">
            <b title={membro!.name}>
              <LinkDaPessoa nick={membro!.nick}>{membro!.name}</LinkDaPessoa>
            </b>
            <span>Ainda sem ficha nesta campanha</span>
          </span>
        </div>
      </li>
    )

  const oQueE =
    sistema === 'dnd2024'
      ? resumo && (resumo.classe || `Nível ${resumo.nivel}`)
      : sistema === 'fu'
        ? resumo && [resumo.classe, `Nível ${resumo.nivel}`].filter(Boolean).join(', ')
        : resumo?.classe

  return (
    <li className={cn('ss-pers', aberto && 'aberto')}>
      <button type="button" className="ss-pers-bt" aria-expanded={aberto} onClick={aoEscolher}>
        <span className="ss-pers-topo">
          <Avatar nome={daLista.name} url={daLista.portraitUrl} className="size-11" />
          <span className="ss-pers-nome">
            <b title={daLista.name}>{daLista.name}</b>
            <span>{[membro?.name, oQueE].filter(Boolean).join(' · ') || 'NPC'}</span>
          </span>
          {resumo?.defesas.map((d) => (
            <span key={d.rotulo} className="ss-defesa" title={d.nome}>
              <small>
                {d.rotulo === 'CA' && <Shield aria-hidden="true" size={11} strokeWidth={2.4} />}
                {d.rotulo}
              </small>
              <b className="num">{d.valor}</b>
            </span>
          ))}
        </span>
        <span className="ss-pv">
          <span className="jg-barra">
            {resumo && <span style={{ width: `${resumo.pvPct}%`, background: resumo.pvCor }} />}
          </span>
          <span className="num">
            <b>{resumo?.pvAtual ?? '—'}</b> / {resumo?.pvMaximo ?? '—'} PV
          </span>
        </span>
        {resumo && (
          <span className="ss-marcas">
            {resumo.marcas.map((m) => (
              <b key={m}>{m}</b>
            ))}
            {resumo.notas.map((n) => (
              <span key={n}>{n}</span>
            ))}
          </span>
        )}
      </button>
      {aberto && (
        <div className="ss-pers-acoes">
          {ficha && resumo && (
            <CurarEDano ficha={ficha} sistema={sistema} pvMaximo={resumo.pvMaximo} />
          )}
          <button type="button" className="ss-bt" onClick={() => aoAbrirFicha(daLista.id)}>
            Abrir a ficha aqui
          </button>
        </div>
      )}
    </li>
  )
}

function CurarEDano({
  ficha,
  sistema,
  pvMaximo,
}: {
  ficha: Ficha
  sistema: string
  pvMaximo: number
}) {
  const queryClient = useQueryClient()
  const [pontos, setPontos] = useState(5)
  const [salvando, setSalvando] = useState(false)

  const aplicar = async (tipo: 'curar' | 'dano') => {
    const conta = contaDoMestre(ficha, sistema, tipo, pontos, pvMaximo)
    if (!conta) return
    const chave = chaveDaFicha(ficha.id)
    setSalvando(true)
    // Aparece na hora; se a API recusar, volta ao que estava lá.
    queryClient.setQueryData<Ficha>(chave, (f) => f && aplicarRemendo(f, { data: conta.data }))
    try {
      queryClient.setQueryData<Ficha>(chave, await remendarFicha(ficha.id, { data: conta.data }))
      if (conta.lembrete) avisar(conta.lembrete)
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
      void queryClient.invalidateQueries({ queryKey: chave, exact: true })
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="ss-curar">
      <div className="ss-passos">
        <button
          type="button"
          aria-label="Diminuir"
          onClick={() => setPontos((p) => Math.max(1, p - 1))}
        >
          −
        </button>
        <input
          inputMode="numeric"
          aria-label="Pontos"
          value={pontos || ''}
          onFocus={(e) => e.target.select()}
          onChange={(e) => setPontos(Number(e.target.value.replace(/\D/g, '').slice(0, 3)))}
        />
        <button
          type="button"
          aria-label="Aumentar"
          onClick={() => setPontos((p) => Math.min(999, p + 1))}
        >
          +
        </button>
      </div>
      <button
        type="button"
        className="ss-acao cura"
        disabled={salvando || !pontos}
        onClick={() => void aplicar('curar')}
      >
        <Heart aria-hidden="true" size={15} strokeWidth={2} /> Curar
      </button>
      <button
        type="button"
        className="ss-acao dano"
        disabled={salvando || !pontos}
        onClick={() => void aplicar('dano')}
      >
        <Swords aria-hidden="true" size={15} strokeWidth={2} /> Dano
      </button>
    </div>
  )
}
