import { Eye, EyeOff, Gift, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { ModalDaCriacao } from '@/features/homebrew/ModalDaCriacao'
import { ModalDar } from '@/features/homebrew/ModalDar'
import { tiposDoSistema } from '@/features/homebrew/sistemas'
import { ModalDaOficina } from '@/features/oficina/ModalDaOficina'
import type { DetalheDaCampanha } from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  apagarCriacao,
  criarCriacao,
  darCriacao,
  editarCriacao,
  liberarCriacao,
  useHomebrew,
  useRecarregarHomebrew,
  type Criacao,
  type CriacaoSalva,
  type TipoDeCriacao,
} from '@/lib/api/homebrew'
import { avisar } from '@/lib/avisos'
import { ModalConfirmar } from './ModalConfirmar'
import { Secao } from './Secao'
import type { IdDaSecao } from './secoes'

type Aberto =
  | { modal: 'criar' | 'catalogo' | 'oficina' }
  | { modal: 'editar' | 'dar' | 'apagar'; criacao: Criacao }
  | null

/**
 * As criações próprias do mestre para a campanha. Cada uma nasce escondida; as
 * liberadas os jogadores leem aqui e usam nas fichas e na criação de personagem.
 */
export function SecaoHomebrew({
  detalhe,
  aberta,
  onAlternar,
}: {
  detalhe: DetalheDaCampanha
  aberta: boolean
  onAlternar: (id: IdDaSecao) => void
}) {
  const mestre = detalhe.role === 'gm'
  const consulta = useHomebrew(detalhe.id)
  const recarregar = useRecarregarHomebrew(detalhe.id)
  const [escolhido, setTipo] = useState<TipoDeCriacao>()
  const [aberto, setAberto] = useState<Aberto>(null)
  const todas = consulta.data ?? []
  const doTipo = (t: TipoDeCriacao) => todas.filter((c) => c.type === t)

  // O jogador só vê as abas que têm alguma coisa.
  const tipos = tiposDoSistema(detalhe.system.slug)
  const abas = mestre ? tipos : tipos.filter((t) => doTipo(t.tipo).length)
  const tipo = abas.find((t) => t.tipo === escolhido) ?? abas[0] ?? tipos[0]
  const { textos, DoCatalogo } = tipo
  const lista = doTipo(tipo.tipo).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const fechar = () => setAberto(null)

  const liberar = async (c: Criacao) => {
    try {
      await liberarCriacao(detalhe.id, c.id, !c.visible)
      await recarregar()
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    }
  }

  const criarDoCatalogo = async (c: CriacaoSalva) => {
    try {
      await criarCriacao(detalhe.id, tipo.tipo, c)
      avisar(`${c.name} está na lista, escondido.`)
      await recarregar()
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    }
  }

  return (
    <Secao
      id="homebrew"
      titulo="Homebrew"
      aberta={aberta}
      onAlternar={onAlternar}
      info={todas.length || undefined}
      acoes={
        mestre && (
          <>
            <Button type="button" size="linha" onClick={() => setAberto({ modal: 'oficina' })}>
              DA OFICINA
            </Button>
            {DoCatalogo && (
              <Button type="button" size="linha" onClick={() => setAberto({ modal: 'catalogo' })}>
                DO CATÁLOGO
              </Button>
            )}
            <Button type="button" size="linha" onClick={() => setAberto({ modal: 'criar' })}>
              <Plus aria-hidden="true" size={15} strokeWidth={1.8} />
              {textos.novo.toUpperCase()}
            </Button>
          </>
        )
      }
    >
      {consulta.isPending && <p className="m-0 text-muted-foreground">Carregando…</p>}
      {consulta.isError && (
        <p className="m-0 text-muted-foreground">
          Não foi possível carregar as criações.{' '}
          <button type="button" className="bj-link" onClick={() => void consulta.refetch()}>
            Tentar de novo
          </button>
        </p>
      )}
      {consulta.isSuccess && !abas.length && (
        <p className="m-0 text-muted-foreground">O mestre ainda não liberou nenhuma criação.</p>
      )}
      {consulta.isSuccess && abas.length > 0 && (
        <>
          <Pilulas
            rotulo="Tipo de criação"
            opcoes={abas.map((t) => {
              const n = doTipo(t.tipo).length
              return { id: t.tipo, rotulo: `${t.textos.plural}${n ? ` (${n})` : ''}` }
            })}
            valor={tipo.tipo}
            aoMudar={setTipo}
          />
          {!mestre && <p className="m-0 text-muted-foreground">{textos.comoUsar}</p>}
          {lista.length ? (
            <ul className="mm-lista">
              {lista.map((c) => (
                <CartaoDaCriacao
                  key={c.id}
                  criacao={c}
                  tipo={tipo}
                  menu={
                    mestre
                      ? [
                          {
                            rotulo: 'Editar',
                            Icone: Pencil,
                            aoEscolher: () => setAberto({ modal: 'editar', criacao: c }),
                          },
                          {
                            rotulo: 'Apagar',
                            Icone: Trash2,
                            perigo: true,
                            aoEscolher: () => setAberto({ modal: 'apagar', criacao: c }),
                          },
                        ]
                      : []
                  }
                >
                  {mestre && (
                    <PeDoMestre
                      visivel={c.visible}
                      liberar={() => liberar(c)}
                      dar={
                        tipo.soNaCriacao ? undefined : () => setAberto({ modal: 'dar', criacao: c })
                      }
                    />
                  )}
                </CartaoDaCriacao>
              ))}
            </ul>
          ) : (
            <p className="m-0 text-muted-foreground">{textos.vazio}</p>
          )}
        </>
      )}

      {(aberto?.modal === 'criar' || aberto?.modal === 'editar') && (
        <ModalDaCriacao
          tipo={tipo}
          criacao={aberto.modal === 'editar' ? aberto.criacao : undefined}
          criacoes={todas}
          aoSalvar={async (c) => {
            if (aberto.modal === 'editar') await editarCriacao(detalhe.id, aberto.criacao.id, c)
            else await criarCriacao(detalhe.id, tipo.tipo, c)
            await recarregar()
          }}
          rodape={
            <p className="m-0 text-[15px] leading-5 text-muted-foreground">
              {aberto.modal === 'editar'
                ? 'As fichas que já têm esta criação não mudam: elas guardam uma cópia.'
                : 'Nasce escondida. Libere para os jogadores quando quiser.'}
            </p>
          }
          onFechar={fechar}
        />
      )}
      {aberto?.modal === 'oficina' && (
        <ModalDaOficina
          campanhaId={detalhe.id}
          sistema={detalhe.system.slug}
          aoLevar={recarregar}
          onFechar={fechar}
        />
      )}
      {DoCatalogo && (
        <DoCatalogo
          aberto={aberto?.modal === 'catalogo'}
          onFechar={fechar}
          aoCriar={(c) => void criarDoCatalogo(c)}
        />
      )}
      {aberto?.modal === 'dar' && (
        <ModalDar
          campanhaId={detalhe.id}
          nome={aberto.criacao.name}
          aoDar={async (ficha) => {
            await darCriacao(detalhe.id, aberto.criacao.id, ficha.id, tipo.partes?.(aberto.criacao))
            avisar(`${aberto.criacao.name} está na ficha de ${ficha.name}.`)
          }}
          onFechar={fechar}
        />
      )}
      {aberto?.modal === 'apagar' && (
        <ModalConfirmar
          aberto
          onFechar={fechar}
          titulo={`Apagar ${aberto.criacao.name}?`}
          texto="Sai da lista da campanha. As fichas que já têm uma cópia continuam com ela."
          rotulo="APAGAR"
          onConfirmar={async () => {
            await apagarCriacao(detalhe.id, aberto.criacao.id)
            await recarregar()
          }}
        />
      )}
    </Secao>
  )
}

/** Quem vê a criação, com DAR PARA… e LIBERAR. */
function PeDoMestre({
  visivel,
  liberar,
  dar,
}: {
  visivel: boolean
  liberar: () => Promise<void>
  dar?: () => void
}) {
  const [mudando, setMudando] = useState(false)
  const Icone = visivel ? Eye : EyeOff
  return (
    <>
      <span className="hb-estado">
        <Icone aria-hidden="true" size={15} strokeWidth={1.8} />
        {visivel ? 'Os jogadores veem' : 'Só você vê'}
      </span>
      <span className="flex flex-wrap gap-2">
        {dar && (
          <Button type="button" size="linha" onClick={dar}>
            <Gift aria-hidden="true" size={14} strokeWidth={1.8} /> DAR PARA…
          </Button>
        )}
        <Button
          type="button"
          size="linha"
          disabled={mudando}
          onClick={() => {
            setMudando(true)
            void liberar().finally(() => setMudando(false))
          }}
        >
          {visivel ? 'ESCONDER' : 'LIBERAR'}
        </Button>
      </span>
    </>
  )
}
