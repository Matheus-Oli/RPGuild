import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { FecharModal, Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import { avisar } from '@/lib/avisos'
import type { Remendo } from '../../../remendo'
import { NIVEIS_DE_MAGIA, type DadosDnd2024 } from '../dados'
import { useCatalogo, useDnd, useNumeros } from '../useDnd'
import { comAtivacao, niveisComEspaco, pactoDisponivel, pagarCusto, restantesDe } from './regras'
import { permiteRitual, type MagiaParaConjurar } from './magias'
import { nomeDaConcentracao, semConcentracao } from './useUso'

/** "Conjurar" uma magia (12.11): gasta o espaço, o uso grátis ou nada (truque e ritual) e liga a concentração. */

type Pagamento =
  | { tipo: 'livre' }
  | { tipo: 'espaco'; nivel: number }
  | { tipo: 'pacto' }
  | { tipo: 'ritual' }
  | { tipo: 'gratis' }

export function ModalDeConjurar({
  magia,
  aberto,
  onFechar,
}: {
  magia: MagiaParaConjurar
  aberto: boolean
  onFechar: () => void
}) {
  return (
    <Modal aberto={aberto} onFechar={onFechar} rotuloId="cj-tit" className="ed-card">
      {aberto && <Conteudo magia={magia} onFechar={onFechar} />}
    </Modal>
  )
}

function Conteudo({ magia, onFechar }: { magia: MagiaParaConjurar; onFechar: () => void }) {
  const { dados: d, mudarDados } = useDnd()
  const n = useNumeros()
  const cat = useCatalogo()
  const truque = magia.nivel === 0
  const niveis = niveisComEspaco(d, n, Math.max(1, magia.nivel))
  const pacto = truque ? undefined : pactoDisponivel(d, n, magia.nivel)
  const recursoGratis = magia.gratis ? n.recursos.find((r) => r.id === magia.gratis) : undefined
  const gratisRestantes = recursoGratis ? restantesDe(d, recursoGratis) : 0
  const ritual = magia.ritual && !truque && permiteRitual(d, cat)
  const bloqueio = n.ativacoes.find((a) => a.ligada && a.ativacao.blocksSpellcasting)

  const opcoes: { id: string; rotulo: string; pagamento: Pagamento }[] = []
  if (truque)
    opcoes.push({ id: 'truque', rotulo: 'Truque (não gasta espaço)', pagamento: { tipo: 'livre' } })
  if (recursoGratis && gratisRestantes > 0)
    opcoes.push({
      id: 'gratis',
      rotulo: `Conjuração grátis (${gratisRestantes} ${gratisRestantes === 1 ? 'uso' : 'usos'})`,
      pagamento: { tipo: 'gratis' },
    })
  for (const nv of niveis) {
    const i = nv - 1
    const livres = (n.espacos.magia[i] ?? 0) - d.spellcasting.slotsUsed[NIVEIS_DE_MAGIA[i]]
    opcoes.push({
      id: `n${nv}`,
      rotulo: `Espaço de nível ${nv} (${livres} ${livres === 1 ? 'livre' : 'livres'})`,
      pagamento: { tipo: 'espaco', nivel: nv },
    })
  }
  if (pacto !== undefined)
    opcoes.push({
      id: 'pacto',
      rotulo: `Espaço de Pacto (nível ${pacto})`,
      pagamento: { tipo: 'pacto' },
    })
  if (ritual)
    opcoes.push({
      id: 'ritual',
      rotulo: 'Como ritual (+10 minutos, não gasta espaço)',
      pagamento: { tipo: 'ritual' },
    })

  const [escolhida, setEscolhida] = useState(opcoes[0]?.id ?? '')
  const atual = opcoes.find((o) => o.id === escolhida) ?? opcoes[0]
  const conflito = magia.concentracao && !!d.concentration && d.concentration.id !== magia.id

  const conjurar = () => {
    if (!atual || bloqueio) return
    const p = atual.pagamento
    mudarDados((agora) => {
      let rem: Remendo<DadosDnd2024> = {}
      if (p.tipo === 'espaco')
        rem = pagarCusto(agora, { tipo: 'espaco', niveis: [], minimo: 1 }, p.nivel)
      else if (p.tipo === 'pacto')
        rem = pagarCusto(agora, { tipo: 'espaco', niveis: [], minimo: 1 }, 0)
      else if (p.tipo === 'gratis' && recursoGratis)
        rem = {
          resources: {
            [recursoGratis.id]: { used: (agora.resources[recursoGratis.id]?.used ?? 0) + 1 },
          },
        }
      // Concentração: só uma; a anterior acaba (e as ativações que dependiam dela).
      let base = agora
      if (magia.concentracao) {
        const sem = semConcentracao(agora)
        base = { ...agora, activations: sem.activations as DadosDnd2024['activations'] }
        rem = { ...rem, concentration: { kind: 'spell', id: magia.id } }
      }
      if (magia.ativacao)
        rem = {
          ...rem,
          activations: comAtivacao(base, magia.ativacao.id, true, magia.ativacao.concentration),
        }
      else if (magia.concentracao) rem = { ...rem, activations: base.activations }
      return rem
    })
    const como =
      p.tipo === 'espaco'
        ? ` com um espaço de nível ${p.nivel}`
        : p.tipo === 'ritual'
          ? ' como ritual'
          : p.tipo === 'gratis'
            ? ' de graça'
            : p.tipo === 'pacto'
              ? ' com um espaço de Pacto'
              : ''
    avisar(`Conjurou ${magia.nome}${como}.${magia.concentracao ? ' Concentrando.' : ''}`)
    onFechar()
  }

  return (
    <>
      <div className="ed-cab">
        <h2 id="cj-tit">Conjurar {magia.nome}</h2>
        <FecharModal onClick={onFechar} className="static" />
      </div>
      <div className="ed-corpo">
        <p className="fx-pq">
          {truque ? 'Truque' : `Nível ${magia.nivel}`}
          {magia.concentracao ? ' · concentração' : ''}
          {magia.ritual ? ' · ritual' : ''}
        </p>
        {bloqueio && (
          <p className="text-vinho">
            Não dá para conjurar: {bloqueio.nome} está ligada. Desligue-a antes.
          </p>
        )}
        {opcoes.length === 0 && !bloqueio && (
          <p className="text-vinho">
            Sem espaço de magia{magia.nivel > 1 ? ` de nível ${magia.nivel} ou maior` : ''}{' '}
            disponível.
          </p>
        )}
        {opcoes.length > 0 && (
          <div className="bj-chips" role="group" aria-label="Como conjurar">
            {opcoes.map((o) => (
              <button
                key={o.id}
                type="button"
                className="bj-chip"
                aria-pressed={atual?.id === o.id}
                onClick={() => setEscolhida(o.id)}
              >
                {o.rotulo}
              </button>
            ))}
          </div>
        )}
        {conflito && (
          <p>
            Você já concentra em <b>{nomeDaConcentracao(d, n, cat)}</b>. Conjurar{' '}
            <b>{magia.nome}</b> encerra essa concentração.
          </p>
        )}
      </div>
      <div className="ed-pe">
        <Button type="button" size="linha" onClick={onFechar}>
          CANCELAR
        </Button>
        <Button type="button" size="linha" disabled={!atual || !!bloqueio} onClick={conjurar}>
          <Sparkles aria-hidden="true" size={15} strokeWidth={1.8} />
          {conflito ? 'ENCERRAR E CONJURAR' : 'CONJURAR'}
        </Button>
      </div>
    </>
  )
}
