import { ArrowUpCircle, Undo2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { CampoNumerico } from '../../../componentes/campos'
import { EdicaoDoMestre } from '../../../componentes/EdicaoDoMestre'
import { calculos } from '../calculos'
import { DADOS_DE_VIDA } from '../dados'
import { numerosDaFicha } from '../motor'
import { useCatalogo, useDnd } from '../useDnd'
import type { NivelAlvoNaNavegacao } from '../criacao/estado'
import { AssistenteDeNivel } from './AssistenteDeNivel'
import { desfazerNivel, ultimoNivel } from './montar'

/** O nível alvo que o assistente de criação mandou na navegação, se houver. */
function alvoDaNavegacao(state: unknown): number | null {
  const n = (state as Partial<NivelAlvoNaNavegacao> | null)?.subirAteNivel
  return typeof n === 'number' && n > 1 ? n : null
}

/**
 * "Subir de nível" e "Desfazer último nível" no cabeçalho da ficha: só para quem edita (o dono)
 * e só na ficha com a classe do catálogo. No nível total 20, o subir fica desativado.
 *
 * Depois do assistente de criação com nível inicial acima de 1, abre sozinho e repete o "Subir de
 * nível" até o alvo, com "Nível X de Y". Cada nível confirmado já fica salvo na ficha: fechar no
 * meio deixa a ficha no último nível confirmado, e dá para continuar pelo botão de sempre.
 */
export function BotoesDeNivel() {
  const { dados: d, podeEditar, mudarDados, mestre, naCriacao } = useDnd()
  const cat = useCatalogo()
  const location = useLocation()
  const navigate = useNavigate()
  // O alvo sai do `state` assim que é lido: recarregar a página não reabre a sequência.
  const [alvo, setAlvo] = useState<number | null>(() => alvoDaNavegacao(location.state))
  const [subindo, setSubindo] = useState(() => alvoDaNavegacao(location.state) !== null)
  // Cada nível da sequência é um assistente novo (lê a ficha já com o nível anterior).
  const [passoDaSequencia, setPassoDaSequencia] = useState(0)
  const [desfazendo, setDesfazendo] = useState(false)
  const [emAndamento, setEmAndamento] = useState(false)
  const [confirmandoSaida, setConfirmandoSaida] = useState(false)

  useEffect(() => {
    if (alvoDaNavegacao(location.state) === null) return
    void navigate(`${location.pathname}${location.search}`, { replace: true, state: null })
  }, [location.state, location.pathname, location.search, navigate])

  // O assistente fica só na memória: fechar a aba perde tudo, e o navegador avisa.
  const avisarAoSair = subindo && emAndamento
  useEffect(() => {
    if (!avisarAoSair) return
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', aviso)
    return () => window.removeEventListener('beforeunload', aviso)
  }, [avisarAoSair])

  if (!podeEditar && mestre && !naCriacao) return <NivelDoMestre />
  if (!podeEditar || !d.identity.classes[0]?.ref) return null
  const liberadas = d.levelUpsGranted
  const total = calculos.nivelTotal(d)
  const ultimo = ultimoNivel(d)

  const fechar = () => {
    setSubindo(false)
    setEmAndamento(false)
    setConfirmandoSaida(false)
    setAlvo(null)
  }
  // Na sequência, o nível que este assistente ganha; ao confirmar, segue para o próximo ou encerra.
  const ganhando = total + 1
  const naSequencia = alvo !== null && ganhando <= alvo
  const confirmar = () => {
    // Cada nível ganho gasta uma subida liberada pelo mestre (se houver).
    mudarDados((agora) =>
      agora.levelUpsGranted > 0 ? { levelUpsGranted: agora.levelUpsGranted - 1 } : {},
    )
    if (naSequencia && ganhando < alvo && ganhando < 20) {
      setEmAndamento(false)
      setPassoDaSequencia((p) => p + 1)
      return
    }
    fechar()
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
    <>
      <button
        type="button"
        className="bj-link nv-bt"
        disabled={total >= 20}
        title={total >= 20 ? 'nível máximo' : 'Ganhar um nível (numa classe atual ou nova)'}
        onClick={() => setSubindo(true)}
      >
        <ArrowUpCircle aria-hidden="true" size={16} strokeWidth={1.8} /> Subir de nível
      </button>
      {liberadas > 0 && total < 20 && (
        <span className="nv-liberada" role="status">
          {liberadas === 1
            ? 'O mestre liberou 1 subida de nível.'
            : `O mestre liberou ${liberadas} subidas de nível.`}
        </span>
      )}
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
        className="ed-card cr-modal"
      >
        {subindo && (
          <AssistenteDeNivel
            key={passoDaSequencia}
            progresso={naSequencia ? { nivel: ganhando, alvo } : undefined}
            aoFechar={pedirParaFechar}
            aoConfirmar={confirmar}
            aoMudarAndamento={setEmAndamento}
          />
        )}
        {confirmandoSaida && (
          <div className="cr-sair" role="alertdialog" aria-labelledby="nv-sair-tit">
            <div className="cr-sair-caixa">
              <h3 id="nv-sair-tit">Sair sem subir de nível?</h3>
              <p>
                O nível ainda não foi gravado. O que você escolheu se perde ao sair.
                {naSequencia &&
                  ` A ficha fica salva no nível ${total}; para chegar ao ${alvo}, use o "Subir de nível" depois.`}
              </p>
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
    </>
  )
}

/**
 * O mestre vendo a ficha de um jogador: a XP e "Liberar subida de nível". O jogador vê o aviso ao lado
 * do "Subir de nível" e sobe pelo assistente (cada nível ganho gasta uma subida liberada).
 */
function NivelDoMestre() {
  const { dados: d, mudarComoMestre } = useDnd()
  const total = calculos.nivelTotal(d)
  const liberadas = d.levelUpsGranted
  const pendentes = Math.min(liberadas, 20 - total)
  return (
    <span className="nv-mestre">
      <label className="nv-xp">
        <span className="lb">XP</span>
        <EdicaoDoMestre>
          <CampoNumerico
            rotulo="XP do personagem"
            valor={d.identity.xp ?? 0}
            min={0}
            max={9999999}
            aoMudar={(xp) => mudarComoMestre({ identity: { xp } })}
          />
        </EdicaoDoMestre>
      </label>
      <button
        type="button"
        className="bj-link nv-bt"
        disabled={total + liberadas >= 20}
        title={
          total + liberadas >= 20
            ? 'O personagem já chega ao nível 20 com o que foi liberado'
            : 'O jogador vê o aviso e sobe pelo assistente de "Subir de nível"'
        }
        onClick={() => mudarComoMestre({ levelUpsGranted: Math.min(19, liberadas + 1) })}
      >
        <ArrowUpCircle aria-hidden="true" size={16} strokeWidth={1.8} /> Liberar subida de nível
      </button>
      {pendentes > 0 && (
        <span className="nv-liberada" role="status">
          {pendentes === 1
            ? '1 liberada, esperando o jogador'
            : `${pendentes} liberadas, esperando o jogador`}
          <button
            type="button"
            className="bj-link"
            onClick={() => mudarComoMestre({ levelUpsGranted: liberadas - 1 })}
          >
            Desfazer
          </button>
        </span>
      )}
    </span>
  )
}
