import {
  Check,
  ChevronLeft,
  ChevronsDownUp,
  ChevronsUpDown,
  Cloud,
  Crown,
  Ellipsis,
  LayoutGrid,
  Pencil,
  RotateCcw,
  Trash2,
  TriangleAlert,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Avatar } from '@/components/comum/Avatar'
import { BotoesFlutuantes } from '@/components/comum/BotoesFlutuantes'
import { MusicaDaMesa } from '@/features/musica/MusicaDaMesa'
import { Pagina } from '@/components/comum/Pagina'
import { Button } from '@/components/ui/button'
import { useCelular } from '@/features/agenda/useCelular'
import { AlertaDaRolagem } from '@/features/rolagens/AlertaDaRolagem'
import { DadosNaTela } from '@/features/rolagens/DadosNaTela'
import { useBandeja, useBandejaDaTela, useFecharBandejaAoSair } from '@/features/rolagens/estado'
import { BotaoDaBandeja, PainelDaBandeja } from '@/features/rolagens/PainelDaBandeja'
import { tourDaFicha } from '@/features/tours/definicoes/character'
import { TourDaTela } from '@/features/tours/TourDaTela'
import { useOpcoesDeRegras, type DetalheDaCampanha } from '@/lib/api/campanhas'
import type { Ficha } from '@/lib/api/fichas'
import { avisar } from '@/lib/avisos'
import { useCampanhaAoVivo, useEventoDaCampanha } from '@/lib/tempo-real/campanha'
import { useTextoQueCabe } from './componentes/useTextoQueCabe'
import { BaixarFicha } from './BaixarFicha'
import { ColunaLateral } from './ColunaLateral'
import { ContextoDaFicha, type FichaAberta } from './contexto'
import { FichaMovel } from './FichaMovel'
import { GradeDaFicha } from './GradeDaFicha'
import { BotaoDaJanelaDaCampanha, JanelaDaCampanha } from './janela/JanelaDaCampanha'
import { useMapaNaTela } from './janela/useMapaNaTela'
import { recolherTudoNoCelular, recolherTudoNoPC, temCardAberto } from './layout'
import { MenuSuspenso } from './MenuSuspenso'
import { ModalEditarPersonagem } from './ModalEditarPersonagem'
import { ModalExcluirFicha } from './ModalExcluirFicha'
import { RetratoDaFicha } from './RetratoDaFicha'
import { ContextoDasRolagens } from './rolagens/contexto'
import { PainelDeRolagens, RolagensNoCelular } from './rolagens/PainelDeRolagens'
import { useRolagensNaFicha } from './rolagens/useRolagensNaFicha'
import { linkDasFichas } from './regras'
import type { Mudanca } from './remendo'
import { definicaoDoSistema } from './sistemas/registro'
import type { DefinicaoDeSistema } from './sistemas/tipos'
import { BotoesDoD100, type AcoesDoD100 } from '@/features/rolagens/AcoesDoD100'
import { BotoesDoFu, type AcoesDoFu } from '@/features/rolagens/AcoesDoFu'
import type { Rolagem } from '@/lib/api/rolagens'
import { useLayoutDaFicha } from './useLayoutDaFicha'
import { useSalvamentoAutomatico, type EstadoDoSalvamento } from './useSalvamentoAutomatico'

function IndicadorDeSalvamento({
  estado,
  tentarDeNovo,
}: {
  estado: EstadoDoSalvamento
  tentarDeNovo: () => void
}) {
  if (estado === 'parado') return null
  if (estado === 'erro')
    return (
      <span className="fx-salvo erro" role="status">
        <TriangleAlert aria-hidden="true" size={15} strokeWidth={2} />
        Não foi possível salvar.
        <button type="button" className="bj-link" onClick={tentarDeNovo}>
          Tentar de novo
        </button>
      </span>
    )
  return (
    <span className="fx-salvo" role="status">
      {estado === 'salvando' ? (
        <Cloud aria-hidden="true" size={15} strokeWidth={2} />
      ) : (
        <Check aria-hidden="true" size={15} strokeWidth={2.2} />
      )}
      {estado === 'salvando' ? 'Salvando…' : 'Salvo'}
    </span>
  )
}

interface FichaAbertaNaTelaProps {
  ficha: Ficha
  campanha: DetalheDaCampanha
}

/** A ficha carregada: cabeçalho, os cards do sistema da campanha (PC ou celular) e o organizar. */
export function FichaAbertaNaTela({ ficha, campanha }: FichaAbertaNaTelaProps) {
  const doSistema = definicaoDoSistema(campanha.system.slug)
  const dados = useMemo(() => doSistema?.lerDados(ficha.data), [doSistema, ficha.data])
  // A forma da ficha (Call of Cthulhu: investigador ou criatura) troca os cards e o layout padrão.
  const variante = doSistema && dados !== undefined ? doSistema.variante?.(dados as never) : null
  const def = useMemo(
    () => (doSistema && variante ? { ...doSistema, ...variante } : doSistema) as typeof doSistema,
    [doSistema, variante],
  )
  const opcoesDeRegras = useOpcoesDeRegras(campanha.id, campanha.ruleOptions)
  const salvamento = useSalvamentoAutomatico(ficha.id)
  const layout = useLayoutDaFicha(ficha.id)
  const celular = useCelular()
  const [organizando, setOrganizando] = useState(false)
  const [editando, setEditando] = useState(false)
  const [menu, setMenu] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const excluiuAqui = useRef(false)
  const navigate = useNavigate()
  const tituloRef = useTextoQueCabe<HTMLHeadingElement>(16)
  const organizarRef = useTextoQueCabe<HTMLButtonElement>()
  const minimizarRef = useTextoQueCabe<HTMLButtonElement>()
  const restaurarRef = useTextoQueCabe<HTMLButtonElement>()
  const concluirRef = useTextoQueCabe<HTMLButtonElement>()

  const { mudar } = salvamento

  // "Minimizar tudo" usa o mesmo caminho do recolher de cada card: a lista `collapsed` do layout (PC
  // ou celular), salva por pessoa e por ficha.
  const recolhidosAgora = (celular ? layout.salvo.mobile : layout.salvo.desktop)?.collapsed
  const minimizar = def ? temCardAberto(def, recolhidosAgora) : false
  const alternarTudo = () => {
    if (!def) return
    if (celular) layout.mudarCelular(recolherTudoNoCelular(def, minimizar, layout.salvo.mobile))
    else layout.mudarPC(recolherTudoNoPC(def, minimizar, layout.salvo.desktop))
  }
  const contexto = useMemo<FichaAberta | null>(() => {
    if (!def || dados === undefined) return null
    return {
      ficha,
      dados,
      podeEditar: ficha.canEdit,
      mudarDados: (mudanca: Mudanca<unknown>) => {
        if (!ficha.canEdit) return
        mudar((atual) => ({
          data: (typeof mudanca === 'function'
            ? mudanca(def.lerDados(atual.data))
            : mudanca) as Record<string, unknown>,
        }))
      },
      mestre: campanha.role === 'gm',
      mudarComoMestre: (mudanca: Mudanca<unknown>) => {
        if (campanha.role !== 'gm') return
        mudar((atual) => ({
          data: (typeof mudanca === 'function'
            ? mudanca(def.lerDados(atual.data))
            : mudanca) as Record<string, unknown>,
        }))
      },
      mudarNotas: (mudanca) => {
        if (!ficha.canEdit) return
        mudar((atual) => ({
          notes: (typeof mudanca === 'function' ? mudanca(atual.notes) : mudanca) as Record<
            string,
            unknown
          >,
        }))
      },
    }
  }, [def, dados, ficha, mudar, campanha.role])

  const rolagens = useRolagensNaFicha(ficha, campanha, {
    def: (def as DefinicaoDeSistema<unknown> | null) ?? null,
    dados,
    mudarDados: contexto?.mudarDados ?? (() => {}),
  })
  const { rolarNaFicha, mestre, modo, setModo, escondida, setEscondida, alerta, fecharAlerta } =
    rolagens
  const { destino } = rolagens
  const d100 = def?.rolagem === 'd100'
  /** Call of Cthulhu: o forçar e o gastar Sorte, no histórico e no alerta. */
  const acoesDoD100: AcoesDoD100 | undefined =
    d100 && ficha.canEdit
      ? {
          sorte:
            def?.sorte && dados !== undefined && (def.sorte.mesaDeixa?.(opcoesDeRegras) ?? true)
              ? def.sorte.atual(dados)
              : 0,
          forcar: rolagens.forcar,
          gastarSorte: rolagens.gastarSorte,
        }
      : undefined
  /** Fabula Ultima: invocar Trait e Bond (só personagem de jogador tem Fabula Points). */
  const acoesDoFu: AcoesDoFu | undefined =
    def?.invocacoes &&
    dados !== undefined &&
    ficha.canEdit &&
    (def.invocacoes.valem ? def.invocacoes.valem(dados, ficha.isNpc) : !ficha.isNpc)
      ? {
          ...def.invocacoes.ler(dados),
          invocarTrait: rolagens.invocarTrait,
          invocarBond: rolagens.invocarBond,
          anotarOportunidade: rolagens.anotarOportunidade,
        }
      : undefined
  const acoesDaRolagem = acoesDoD100
    ? (r: Rolagem) => <BotoesDoD100 rolagem={r} acoes={acoesDoD100} />
    : acoesDoFu
      ? (r: Rolagem) => <BotoesDoFu rolagem={r} acoes={acoesDoFu} />
      : undefined
  const conteudoDasRolagens = {
    fichaId: ficha.id,
    podeRolar: rolarNaFicha.podeRolar,
    mestre,
    modo,
    aoMudarModo: setModo,
    rolagem: def?.rolagem,
    extras: rolagens.extras,
    aoMudarExtras: rolagens.setExtras,
    acoes: acoesDaRolagem,
    escondida,
    aoMudarEscondida: setEscondida,
  }

  const bandeja = useBandejaDaTela(campanha.id)
  const bandejaAberta = bandeja.aberta
  useFecharBandejaAoSair(campanha.id)

  // Documentos e mapa da campanha numa janela por cima da ficha. Só monta na primeira vez que abre;
  // depois, fechar só esconde (não perde o documento aberto).
  const [janelaAberta, setJanelaAberta] = useState(false)
  const [janelaMontada, setJanelaMontada] = useState(false)
  const comMapa = useMapaNaTela(campanha.id) !== null
  const abrirJanela = () => {
    setJanelaMontada(true)
    setJanelaAberta(true)
    // No celular, as duas gavetas disputam a mesma parte da tela: uma fecha a outra.
    if (celular) bandeja.fechar()
  }
  useEffect(() => {
    if (!celular) return
    return useBandeja.subscribe((s) => {
      if (s.abertaEm === campanha.id) setJanelaAberta(false)
    })
  }, [celular, campanha.id])

  const voltar = linkDasFichas(campanha.id)

  // Os eventos da ficha chegam direto para o dono e o mestre; a conexão fica aberta com a campanha.
  useCampanhaAoVivo(campanha.id)
  useEventoDaCampanha('CharacterUpdated', ({ characterId, patch, updatedAt }) => {
    if (characterId === ficha.id) salvamento.aplicarRemoto(patch, updatedAt)
  })
  useEventoDaCampanha('CharacterDeleted', ({ characterId }) => {
    if (characterId !== ficha.id || excluiuAqui.current) return
    avisar('Esta ficha foi excluída.')
    void navigate(voltar)
  })

  return (
    <Pagina className="ficha max-w-none">
      <TourDaTela
        tour={(def ?? doSistema)?.tour ?? tourDaFicha}
        pronto={!!contexto && layout.carregado}
      />
      <Link to={voltar} className="fx-voltar">
        <ChevronLeft aria-hidden="true" size={16} strokeWidth={2} /> Voltar para a campanha
      </Link>

      <header className="fx-cabecalho">
        <RetratoDaFicha ficha={ficha} mudar={mudar} className="fx-retrato" />
        <div className="fx-quem">
          <Link to={`/campanhas/${campanha.id}`} className="fx-campanha">
            {campanha.name}
          </Link>
          <div className="fx-nome-linha">
            <h1 ref={tituloRef}>{ficha.name}</h1>
            {ficha.isNpc && (
              <span className="npc-selo">
                <Crown aria-hidden="true" size={13} strokeWidth={2} /> Ficha de NPC
              </span>
            )}
            {ficha.canEdit && def && (
              <button
                type="button"
                className="fx-editar"
                aria-label="Editar personagem"
                data-tour="ficha-editar"
                title="Editar nome, espécie, classe e nível"
                onClick={() => setEditando(true)}
              >
                <Pencil aria-hidden="true" size={16} strokeWidth={1.8} />
              </button>
            )}
          </div>
          {def && dados !== undefined && <span className="fx-resumo">{def.resumo(dados)}</span>}
          {def?.AcoesDoCabecalho && contexto && (
            <ContextoDaFicha.Provider value={contexto}>
              <def.AcoesDoCabecalho />
            </ContextoDaFicha.Provider>
          )}
          {!ficha.canEdit && (
            <span className="fx-pq">
              Ficha de {ficha.owner.name}.{' '}
              {campanha.role === 'gm' && ['dnd2024', 'coc', 'fu'].includes(campanha.system.slug)
                ? 'Você muda PV, nível, XP e dinheiro; o resto, só o dono.'
                : 'Só o dono edita.'}
            </span>
          )}
        </div>
        <div className="fx-acoes">
          <IndicadorDeSalvamento
            estado={salvamento.estado}
            tentarDeNovo={salvamento.tentarDeNovo}
          />
          {def && layout.carregado && (
            <Button
              ref={minimizarRef}
              type="button"
              size="linha"
              className="fx-bt-org"
              onClick={alternarTudo}
            >
              {minimizar ? (
                <ChevronsDownUp aria-hidden="true" size={16} strokeWidth={1.8} />
              ) : (
                <ChevronsUpDown aria-hidden="true" size={16} strokeWidth={1.8} />
              )}
              {minimizar ? 'MINIMIZAR TUDO' : 'EXPANDIR TUDO'}
            </Button>
          )}
          {def && !organizando && (
            <Button
              ref={organizarRef}
              type="button"
              size="linha"
              className="fx-bt-org"
              data-tour="ficha-organizar"
              onClick={() => setOrganizando(true)}
            >
              <LayoutGrid aria-hidden="true" size={16} strokeWidth={1.8} />
              ORGANIZAR FICHA
            </Button>
          )}
          {def && dados !== undefined && (
            <BaixarFicha ficha={ficha} def={def} dados={dados} regras={opcoesDeRegras} />
          )}
          {ficha.canEdit && (
            <span className="fx-ancora">
              <button
                type="button"
                className="fx-mais"
                aria-label="Mais ações"
                aria-haspopup="menu"
                aria-expanded={menu}
                onClick={() => setMenu((m) => !m)}
              >
                <Ellipsis aria-hidden="true" size={18} strokeWidth={2} />
              </button>
              <MenuSuspenso
                aberto={menu}
                onFechar={() => setMenu(false)}
                aDireita
                rotulo="Mais ações"
              >
                <button
                  type="button"
                  role="menuitem"
                  className="perigo"
                  onClick={() => setExcluindo(true)}
                >
                  <Trash2 aria-hidden="true" size={16} strokeWidth={1.8} /> Excluir ficha
                </button>
              </MenuSuspenso>
            </span>
          )}
        </div>
      </header>

      {ficha.isNpc && ficha.canEdit && (
        <div className="npc-faixa" role="note">
          <span className="npc-ico" aria-hidden="true">
            <Crown size={18} strokeWidth={1.8} />
          </span>
          <span>
            <b>Ficha de NPC.</b> <b>{ficha.name}</b> é um personagem do mestre: só você vê esta
            ficha.
          </span>
        </div>
      )}

      {ficha.canEdit && (
        <ModalExcluirFicha
          ficha={ficha}
          aberto={excluindo}
          onFechar={() => setExcluindo(false)}
          aoExcluir={() => (excluiuAqui.current = true)}
        />
      )}

      {!def || !contexto ? (
        <p className="fx-sem-sistema">Este sistema ainda não tem ficha no RPGuild.</p>
      ) : (
        <ContextoDaFicha.Provider value={contexto}>
          <ContextoDasRolagens.Provider value={rolarNaFicha}>
            {celular && (
              <div className="fm-topo" data-tour="ficha-pv">
                <Avatar nome={ficha.name} url={ficha.portraitUrl} className="fm-retrato" />
                <div className="fm-topo-in">
                  <b className="fm-nome">{ficha.name}</b>
                  <def.TopoDoCelular />
                </div>
                {def.SempreAVista && <def.SempreAVista />}
              </div>
            )}

            {organizando && (
              <div className="fx-orgbar" role="status">
                <span className="fx-orgbar-ico" aria-hidden="true">
                  <LayoutGrid size={18} strokeWidth={1.6} />
                </span>
                <span>
                  <b>Organizando a ficha.</b>{' '}
                  {celular
                    ? 'Mude a ordem dos blocos de cada aba pelas setas ou pela alça, e recolha os que quiser.'
                    : 'Arraste os blocos pelo título e mude o tamanho pelo canto de baixo. Os valores continuam editáveis fora deste modo.'}
                </span>
                <Button
                  ref={restaurarRef}
                  type="button"
                  size="linha"
                  onClick={() => (celular ? layout.restaurarCelular() : layout.restaurarPC())}
                >
                  <RotateCcw aria-hidden="true" size={15} strokeWidth={1.8} />
                  RESTAURAR PADRÃO
                </Button>
                <Button
                  ref={concluirRef}
                  type="button"
                  size="linha"
                  onClick={() => setOrganizando(false)}
                >
                  <Check aria-hidden="true" size={15} strokeWidth={2} />
                  CONCLUIR
                </Button>
              </div>
            )}

            {layout.carregado &&
              (celular ? (
                <>
                  <FichaMovel
                    def={def}
                    salvo={layout.salvo.mobile}
                    organizando={organizando}
                    aoMudar={layout.mudarCelular}
                  />
                  {bandejaAberta && (
                    <PainelDaBandeja campanha={campanha} como="gaveta" fichaId={ficha.id} />
                  )}
                </>
              ) : (
                <div className="fx-com-painel">
                  <div className="fx-principal">
                    <GradeDaFicha
                      def={def}
                      salvo={layout.salvo.desktop}
                      organizando={organizando}
                      aoMudar={layout.mudarPC}
                    />
                  </div>
                  <ColunaLateral>
                    <PainelDeRolagens {...conteudoDasRolagens} />
                    {def.SempreAVista && <def.SempreAVista />}
                  </ColunaLateral>
                  {bandejaAberta && (
                    <PainelDaBandeja campanha={campanha} como="flutuante" fichaId={ficha.id} />
                  )}
                </div>
              ))}

            <BotoesFlutuantes>
              {celular && <RolagensNoCelular {...conteudoDasRolagens} />}
              <BotaoDaBandeja campanha={campanha} />
              <BotaoDaJanelaDaCampanha
                aberta={janelaAberta}
                comMapa={comMapa}
                onAbrir={abrirJanela}
              />
            </BotoesFlutuantes>
            <MusicaDaMesa campanhaId={campanha.id} />
            {janelaMontada && (
              <JanelaDaCampanha
                campanha={campanha}
                como={celular ? 'gaveta' : 'flutuante'}
                aberta={janelaAberta}
                onFechar={() => setJanelaAberta(false)}
              />
            )}

            <DadosNaTela ref={destino} />
            <AlertaDaRolagem rolagem={alerta} onFechar={fecharAlerta} acoes={acoesDaRolagem} />

            {ficha.canEdit && (
              <ModalEditarPersonagem
                aberto={editando}
                onFechar={() => setEditando(false)}
                def={def}
                nome={ficha.name}
                dados={dados}
                aoSalvar={(nome, remendo) =>
                  mudar({
                    ...(nome !== ficha.name ? { name: nome } : {}),
                    ...(remendo ? { data: remendo as Record<string, unknown> } : {}),
                  })
                }
              />
            )}
          </ContextoDasRolagens.Provider>
        </ContextoDaFicha.Provider>
      )}
    </Pagina>
  )
}
