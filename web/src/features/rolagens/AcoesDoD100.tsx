import { Clover, RotateCw } from 'lucide-react'
import { useState } from 'react'
import { AreaDeRolagem } from '@/components/comum/AreaDeRolagem'
import { AreaDeTexto, Entrada } from '@/components/comum/Campos'
import { Modal } from '@/components/comum/Modal'
import { Button } from '@/components/ui/button'
import type { Rolagem } from '@/lib/api/rolagens'
import { NOME_DO_NIVEL, nivelComSorte, podeForcar, podeGastarSorte, sucesso } from './niveis'

/** Até quantos caracteres o "como forçou" (o mesmo limite da API). */
const NOTA_MAXIMA = 200

/** Call of Cthulhu: o que o dono da ficha faz depois de um fracasso. */
export interface AcoesDoD100 {
  /** A Sorte atual da ficha. */
  sorte: number
  /** Rola o mesmo teste de novo, forçado (devolve a nova rolagem, ou null). */
  forcar: (rolagem: Rolagem, nota: string) => Promise<Rolagem | null>
  /** Gasta pontos de Sorte na rolagem (true: deu certo). */
  gastarSorte: (rolagem: Rolagem, pontos: number) => Promise<boolean>
}

/**
 * Os botões "Forçar" e "Gastar Sorte" de uma rolagem fracassada (no alerta e no histórico da
 * ficha), cada um com a sua janela. A escolha é uma ou outra: depois de uma, a outra some.
 */
export function BotoesDoD100({
  rolagem,
  acoes,
  className,
}: {
  rolagem: Rolagem
  acoes: AcoesDoD100
  className?: string
}) {
  const [aberto, setAberto] = useState<'forcar' | 'sorte' | null>(null)
  const forcar = podeForcar(rolagem)
  const sorte = podeGastarSorte(rolagem, acoes.sorte)
  if (!forcar && !sorte && !aberto) return null
  return (
    <span className={className ?? 'coc-acoes'} onClick={(e) => e.stopPropagation()}>
      {forcar && (
        <button
          type="button"
          className="coc-acao"
          title="Rolar de novo, uma vez, explicando o que o investigador faz de diferente"
          onClick={() => setAberto('forcar')}
        >
          <RotateCw aria-hidden="true" size={14} strokeWidth={2} /> Forçar
        </button>
      )}
      {sorte && (
        <button
          type="button"
          className="coc-acao"
          title="Baixar o resultado com pontos de Sorte, 1 para 1"
          onClick={() => setAberto('sorte')}
        >
          <Clover aria-hidden="true" size={14} strokeWidth={2} /> Gastar Sorte
        </button>
      )}
      <ModalForcar
        rolagem={rolagem}
        aberto={aberto === 'forcar'}
        onFechar={() => setAberto(null)}
        forcar={acoes.forcar}
      />
      <ModalSorte
        rolagem={rolagem}
        aberto={aberto === 'sorte'}
        onFechar={() => setAberto(null)}
        sorte={acoes.sorte}
        gastar={acoes.gastarSorte}
      />
    </span>
  )
}

function ModalForcar({
  rolagem,
  aberto,
  onFechar,
  forcar,
}: {
  rolagem: Rolagem
  aberto: boolean
  onFechar: () => void
  forcar: AcoesDoD100['forcar']
}) {
  const [nota, setNota] = useState('')
  const [enviando, setEnviando] = useState(false)
  const fechar = () => {
    if (enviando) return
    setNota('')
    onFechar()
  }
  const confirmar = async () => {
    setEnviando(true)
    // A janela fecha logo: os dados caem na tela e o resultado aparece no alerta.
    onFechar()
    await forcar(rolagem, nota)
    setNota('')
    setEnviando(false)
  }
  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="coc-forcar-t" className="max-w-[480px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-3.5 p-7 max-lg:p-5"
          onSubmit={(e) => {
            e.preventDefault()
            void confirmar()
          }}
        >
          <h2 id="coc-forcar-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Forçar {rolagem.description ?? 'o teste'}
          </h2>
          <p className="m-0 text-muted-foreground">
            Você rola de novo, uma vez só. Se fracassar outra vez, o mestre decide uma consequência
            séria. Combine com ele antes o que o investigador faz para forçar.
          </p>
          <label htmlFor="coc-forcar-nota" className="text-muted-foreground">
            Como você força o teste? <small>(opcional, aparece para a mesa)</small>
          </label>
          <AreaDeTexto
            id="coc-forcar-nota"
            rows={3}
            maxLength={NOTA_MAXIMA}
            autoFocus
            value={nota}
            onChange={(e) => setNota(e.target.value)}
            placeholder="Ex.: arrombo a porta com o ombro, sem me importar com o barulho"
          />
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" variant="perigo" disabled={enviando}>
              FORÇAR O TESTE
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}

function ModalSorte({
  rolagem,
  aberto,
  onFechar,
  sorte,
  gastar,
}: {
  rolagem: Rolagem
  aberto: boolean
  onFechar: () => void
  sorte: number
  gastar: AcoesDoD100['gastarSorte']
}) {
  const total = rolagem.total ?? 0
  const alvo = rolagem.check?.target ?? 0
  const maximo = Math.max(0, Math.min(sorte, total - 1))
  // Sugestão: o que falta para passar (sem passar da Sorte que há).
  const sugerido = Math.min(maximo, Math.max(1, total - alvo))
  const [texto, setTexto] = useState(String(sugerido))
  const [enviando, setEnviando] = useState(false)
  const pontos = Number.parseInt(texto, 10) || 0
  const valido = pontos >= 1 && pontos <= maximo
  const nivel = valido ? nivelComSorte(total, alvo, pontos) : null
  const fechar = () => {
    if (enviando) return
    setTexto(String(sugerido))
    onFechar()
  }
  const confirmar = async () => {
    if (!valido) return
    setEnviando(true)
    if (await gastar(rolagem, pontos)) onFechar()
    setEnviando(false)
  }
  return (
    <Modal aberto={aberto} onFechar={fechar} rotuloId="coc-sorte-t" className="max-w-[440px]">
      <AreaDeRolagem>
        <form
          className="flex flex-col gap-3.5 p-7 max-lg:p-5"
          onSubmit={(e) => {
            e.preventDefault()
            void confirmar()
          }}
        >
          <h2 id="coc-sorte-t" className="m-0 font-cinzel text-[21px] leading-7 font-bold">
            Gastar Sorte
          </h2>
          <p className="m-0 text-muted-foreground">
            Você tirou <b className="num">{total}</b> contra <b className="num">{alvo}</b>. Cada
            ponto de Sorte baixa o resultado em 1. Você tem <b className="num">{sorte}</b> de Sorte.
            Quem gasta Sorte não ganha a marca de melhoria, e o teste não pode mais ser forçado.
          </p>
          <label htmlFor="coc-sorte-p" className="text-muted-foreground">
            Pontos de Sorte (até {maximo})
          </label>
          <Entrada
            id="coc-sorte-p"
            inputMode="numeric"
            className="num"
            autoFocus
            maxLength={2}
            invalido={!valido}
            value={texto}
            onChange={(e) => setTexto(e.target.value.replace(/\D/g, ''))}
          />
          {nivel && (
            <p className="m-0" role="status">
              Fica <b className="num">{Math.max(total - pontos, 1)}</b>:{' '}
              <b className={sucesso(nivel) ? 'nv-sucesso' : 'nv-fracasso'}>
                {NOME_DO_NIVEL[nivel]}
              </b>
              .
            </p>
          )}
          <div className="mt-2 flex justify-end gap-3 max-sm:flex-col-reverse max-sm:[&>*]:w-full">
            <Button type="button" onClick={fechar} disabled={enviando}>
              CANCELAR
            </Button>
            <Button type="submit" disabled={!valido || enviando}>
              {enviando ? 'GASTANDO…' : `GASTAR ${valido ? pontos : ''}`}
            </Button>
          </div>
        </form>
      </AreaDeRolagem>
    </Modal>
  )
}
