import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { Avatar } from '@/components/comum/Avatar'
import { ContextoDaFicha } from '@/features/fichas/contexto'
import { FichaMovel } from '@/features/fichas/FichaMovel'
import { IndicadorDeSalvamento } from '@/features/fichas/IndicadorDeSalvamento'
import { ContextoDasRolagens } from '@/features/fichas/rolagens/contexto'
import { HistoricoDasRolagens, SeletorDaRolagem } from '@/features/fichas/rolagens/PainelDeRolagens'
import { useFichaNaTela } from '@/features/fichas/useFichaNaTela'
import { AlertaDaRolagem } from '@/features/rolagens/AlertaDaRolagem'
import { DadosNaTela } from '@/features/rolagens/DadosNaTela'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { useFicha, type Ficha } from '@/lib/api/fichas'
import { avisar } from '@/lib/avisos'
import { useEventoDaCampanha } from '@/lib/tempo-real/campanha'

/**
 * A ficha dentro do Modo sessão: as mesmas partes do celular (o resumo no alto, as abas e os cards
 * numa coluna), clicável para rolar. Numa coluna larga, os cards ficam em duas.
 */
export function FichaNaSessao({
  fichaId,
  campanha,
  aoSumir,
}: {
  fichaId: string
  campanha: DetalheDaCampanha
  /** A ficha foi excluída. */
  aoSumir?: () => void
}) {
  const ficha = useFicha(fichaId)
  if (ficha.data) return <Aberta ficha={ficha.data} campanha={campanha} aoSumir={aoSumir} />
  return (
    <div className="ss-aviso">
      {ficha.isError ? (
        <>
          <p>Não deu para abrir a ficha.</p>
          <button type="button" className="ss-bt" onClick={() => void ficha.refetch()}>
            Tentar de novo
          </button>
        </>
      ) : (
        <p>Abrindo a ficha…</p>
      )}
    </div>
  )
}

function Aberta({
  ficha,
  campanha,
  aoSumir,
}: {
  ficha: Ficha
  campanha: DetalheDaCampanha
  aoSumir?: () => void
}) {
  const { def, contexto, salvamento, layout, rolagens, conteudoDasRolagens, acoesDaRolagem } =
    useFichaNaTela(ficha, campanha)
  const { rolarNaFicha, destino, alerta, fecharAlerta } = rolagens
  const [comHistorico, setComHistorico] = useState(false)

  useEventoDaCampanha('CharacterDeleted', ({ characterId }) => {
    if (characterId !== ficha.id) return
    avisar('Esta ficha foi excluída.')
    aoSumir?.()
  })

  if (!def || !contexto)
    return <p className="ss-aviso">Este sistema ainda não tem ficha no RPGuild.</p>

  return (
    <ContextoDaFicha.Provider value={contexto}>
      <ContextoDasRolagens.Provider value={rolarNaFicha}>
        <AreaDeRolagem rotulo={`Ficha de ${ficha.name}`}>
          <div className="ficha ss-ficha">
            <div className="fm-topo">
              <Avatar nome={ficha.name} url={ficha.portraitUrl} className="fm-retrato" />
              <div className="fm-topo-in">
                <b className="fm-nome" title={ficha.name}>
                  {ficha.name}
                </b>
                <def.TopoDoCelular />
              </div>
            </div>
            <IndicadorDeSalvamento
              estado={salvamento.estado}
              tentarDeNovo={salvamento.tentarDeNovo}
            />
            <SeletorDaRolagem {...conteudoDasRolagens} />
            {def.SempreAVista && <def.SempreAVista />}
            {layout.carregado && (
              <FichaMovel
                def={def}
                salvo={layout.salvo.mobile}
                organizando={false}
                aoMudar={layout.mudarCelular}
              />
            )}
            <button
              type="button"
              className="ss-bt"
              aria-expanded={comHistorico}
              onClick={() => setComHistorico((v) => !v)}
            >
              {comHistorico ? 'Esconder as rolagens desta ficha' : 'Ver as rolagens desta ficha'}
            </button>
            {comHistorico && <HistoricoDasRolagens {...conteudoDasRolagens} />}
          </div>
        </AreaDeRolagem>
        <DadosNaTela ref={destino} />
        <AlertaDaRolagem rolagem={alerta} onFechar={fecharAlerta} acoes={acoesDaRolagem} />
      </ContextoDasRolagens.Provider>
    </ContextoDaFicha.Provider>
  )
}
