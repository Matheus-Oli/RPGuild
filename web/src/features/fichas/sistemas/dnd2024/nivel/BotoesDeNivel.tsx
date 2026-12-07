import { ArrowUpCircle, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { calculos } from '../calculos'
import { DADOS_DE_VIDA } from '../dados'
import { numerosDaFicha } from '../motor'
import { useCatalogo, useDnd } from '../useDnd'
import { AssistenteDeNivel } from './AssistenteDeNivel'
import { desfazerNivel, ultimoNivel } from './montar'

/**
 * "Subir de nível" e "Desfazer último nível" no cabeçalho da ficha: só para quem edita (o dono)
 * e só na ficha com a classe do catálogo. No nível total 20, o subir fica desativado.
 */
export function BotoesDeNivel() {
  const { dados: d, podeEditar, mudarDados } = useDnd()
  const cat = useCatalogo()
  const [subindo, setSubindo] = useState(false)
  const [desfazendo, setDesfazendo] = useState(false)
  const [emAndamento, setEmAndamento] = useState(false)
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)

  // O assistente fica só na memória: fechar a aba perde tudo, e o navegador avisa.
  const avisarAoSair = subindo && emAndamento
  useEffect(() => {
    if (!avisarAoSair) return
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [avisarAoSair])

  if (!podeEditar || !d.identity.classes[0]?.ref) return null
  const total = calculos.nivelTotal(d)
  const ultimo = ultimoNivel(d)

  const fechar = () => {
    setSubindo(false)
    setEmAndamento(false)
    setConfirmandoSaida(false)
  }
  const pedirParaFechar = () => (emAndamento ? setConfirmandoSaida(true) : fechar())

  const desfazer = () => {
    mudarDados((agora) => {
      const r = desfazerNivel(agora)
      if (!r) return {}
      const max = numerosDaFicha(r.dados, cat).pvMaximo.valor
      const dados = calculos.dadosDeVida(r.dados)
      return {
        identity: { classes: r.dados.identity.classes },
        choices: r.remendoDasEscolhas,
        feats: r.dados.feats,
        abilityIncreases: r.dados.abilityIncreases,
        spellcasting: {
          spells: r.dados.spellcasting.spells,
          spellbook: r.dados.spellcasting.spellbook,
        },
        levelUps: r.dados.levelUps,
        hp: { current: Math.min(agora.hp.current, max) },
        // Os dados de vida gastos não passam do total que sobra.
        hitDice: {
          used: Object.fromEntries(
            DADOS_DE_VIDA.map((dado) => [
              dado,
              Math.min(agora.hitDice.used[dado], dados.find((x) => x.dado === dado)?.total ?? 0),
            ]),
          ),
        },
      }
    })
    setDesfazendo(false)
  }

  return (
    <span className="nv-acoes">
      <button
        type="button"
        className="bj-link nv-bt"
        disabled={total >= 20}
        title={total >= 20 ? 'nível máximo' : 'Ganhar um nível (numa classe atual ou nova)'}
        onClick={() => setSubindo(true)}
      >
        <ArrowUpCircle aria-hidden="true" size={16} strokeWidth={1.8} /> Subir de nível
      </button>
      {ultimo && (
        <button
          type="button"
          className="bj-link nv-bt"
          title="Tira o último nível ganho pelo Subir de nível"
          onClick={() => setDesfazendo(true)}
        >
          <Undo2 aria-hidden="true" size={16} strokeWidth={1.8} /> Desfazer último nível
        </button>
      )}

      <Modal
        aberto={subindo}
        onFechar={pedirParaFechar}
        rotuloId="nv-tit"
        className="ed-card cr-card"
      >
        {subindo && (
          <AssistenteDeNivel
            aoFechar={pedirParaFechar}
            aoConfirmar={fechar}
            aoMudarAndamento={setEmAndamento}
          />
        )}
        {confirmandoSaida && (
          <div className="cr-sair" role="alertdialog" aria-labelledby="nv-sair-tit">
            <div className="cr-sair-caixa">
              <h3 id="nv-sair-tit">Sair sem subir de nível?</h3>
              <p>O nível ainda não foi gravado. O que você escolheu se perde ao sair.</p>
              <div className="ed-pe">
                <Button type="button" size="linha" onClick={() => setConfirmandoSaida(false)}>
                  CONTINUAR
                </Button>
                <Button type="button" size="linha" onClick={fechar}>
                  SAIR
                </Button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {ultimo && (
        <Modal
          aberto={desfazendo}
          onFechar={() => setDesfazendo(false)}
          rotuloId="nv-desfazer-tit"
          className="ed-card"
        >
          <div className="ed-cab">
            <h2 id="nv-desfazer-tit">Desfazer último nível?</h2>
            <FecharModal onClick={() => setDesfazendo(false)} className="static" />
          </div>
          <div className="ed-corpo">
            <p>
              Isso remove o último nível de <b>{ultimo.classe.name}</b> (nível {ultimo.classe.level}
              ) e as escolhas dele: PV do nível, características escolhidas, talentos, aumentos de
              atributo e magias que vieram com ele.
            </p>
          </div>
          <div className="ed-pe">
            <Button type="button" size="linha" onClick={() => setDesfazendo(false)}>
              CANCELAR
            </Button>
            <Button type="button" size="linha" onClick={desfazer}>
              DESFAZER
            </Button>
          </div>
        </Modal>
      )}
    </span>
  )
}
