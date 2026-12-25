import { CircleOff, Globe, Link2, Lock, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Escolha } from '@/components/comum/Escolha'
import { Button } from '@/components/ui/button'
import { ModalConfirmar } from '@/features/campanhas/pagina/ModalConfirmar'
import { Pilulas } from '@/features/fichas/componentes/campos'
import { Rotulado } from '@/features/homebrew/campos'
import { CartaoDaCriacao } from '@/features/homebrew/CartaoDaCriacao'
import { ModalDaCriacao } from '@/features/homebrew/ModalDaCriacao'
import { tiposDoSistema } from '@/features/homebrew/sistemas'
import { mensagemDoErro } from '@/lib/api/formulario'
import type { CriacaoSalva, TipoDeCriacao } from '@/lib/api/homebrew'
import { linkDaDecisao } from '@/lib/api/moderacao'
import {
  apagarItem,
  comoCriacao,
  editarItem,
  linkDoItem,
  mudarVisibilidade,
  publicarItem,
  useRecarregarOficina,
  type ItemDaOficina,
} from '@/lib/api/oficina'
import { avisar } from '@/lib/avisos'
import { copiar } from '@/lib/copiar'
import { Salvamentos } from './BotaoSalvar'
import { SISTEMAS_DA_OFICINA, nomeDoSistema } from './filtros'

type Aberto =
  | { modal: 'criar' | 'catalogo' }
  | { modal: 'editar' | 'apagar' | 'publicar'; item: ItemDaOficina }
  | null

const PUBLICA = 'Aparece na Comunidade e no seu perfil. Qualquer pessoa com conta pode salvar.'
const AUTORIA =
  'Publicando, você confirma que a criação é sua ou que tem permissão de quem fez. Texto copiado de livro pode sair do ar.'
const PRIVADA = 'Só você vê, e quem abrir o link que você mandar.'

/** As minhas criações: um sistema e um tipo de cada vez, para criar já no lugar certo. */
export function MinhasCriacoes({ itens }: { itens: ItemDaOficina[] }) {
  const recarregar = useRecarregarOficina()
  // Começa onde já há alguma coisa (a lista vem da mais nova para a mais antiga).
  const [sistema, setSistema] = useState(itens[0]?.system ?? SISTEMAS_DA_OFICINA[0])
  const [escolhido, setTipo] = useState<TipoDeCriacao | undefined>(itens[0]?.type)
  const [aberto, setAberto] = useState<Aberto>(null)
  const [publica, setPublica] = useState(false)

  const doSistema = itens.filter((i) => i.system === sistema)
  const tipos = tiposDoSistema(sistema)
  const tipo = tipos.find((t) => t.tipo === escolhido) ?? tipos[0]
  const { textos, DoCatalogo } = tipo
  const lista = doSistema
    .filter((i) => i.type === tipo.tipo)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  const fechar = () => setAberto(null)

  const tentar = async (acao: () => Promise<unknown>, aviso: string) => {
    try {
      await acao()
      await recarregar()
      avisar(aviso)
    } catch (e) {
      avisar(mensagemDoErro(e), 'erro')
    }
  }

  const tornarPrivada = (i: ItemDaOficina) =>
    tentar(
      () => mudarVisibilidade(i.id, false),
      `${i.name} agora é privada. Quem já tem o link ainda abre.`,
    )

  const copiarLink = async (i: ItemDaOficina) => {
    const endereco = window.location.origin + linkDoItem(i.code)
    if (await copiar(endereco)) avisar('Link copiado.')
    else avisar(`Não foi possível copiar. O link é ${endereco}`, 'erro')
  }

  return (
    <>
      <div className="flex flex-col gap-3">
        <Pilulas
          rotulo="Sistema"
          opcoes={SISTEMAS_DA_OFICINA.map((s) => ({ id: s, rotulo: nomeDoSistema(s) }))}
          valor={sistema}
          aoMudar={setSistema}
        />
        <Pilulas
          rotulo="Tipo de criação"
          opcoes={tipos.map((t) => {
            const n = doSistema.filter((i) => i.type === t.tipo).length
            return { id: t.tipo, rotulo: `${t.textos.plural}${n ? ` (${n})` : ''}` }
          })}
          valor={tipo.tipo}
          aoMudar={setTipo}
        />
      </div>
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          onClick={() => {
            setPublica(false)
            setAberto({ modal: 'criar' })
          }}
        >
          <Plus aria-hidden="true" size={17} strokeWidth={1.8} />
          {textos.novo.toUpperCase()}
        </Button>
        {DoCatalogo && (
          <Button type="button" onClick={() => setAberto({ modal: 'catalogo' })}>
            DO CATÁLOGO
          </Button>
        )}
      </div>
      {lista.length ? (
        <ul className="mm-lista">
          {lista.map((i) => (
            <CartaoDaCriacao
              key={i.id}
              ver="abrir"
              criacao={comoCriacao(i)}
              tipo={tipo}
              subtitulo={
                i.removalId ? (
                  <>
                    <CircleOff aria-hidden="true" size={15} strokeWidth={1.8} />
                    Fora do ar, só você vê
                  </>
                ) : (
                  <>
                    {i.public ? (
                      <Globe aria-hidden="true" size={15} strokeWidth={1.8} />
                    ) : (
                      <Lock aria-hidden="true" size={15} strokeWidth={1.8} />
                    )}
                    {i.public ? 'Pública' : 'Privada, só com o link'}
                  </>
                )
              }
              menu={[
                {
                  rotulo: 'Editar',
                  Icone: Pencil,
                  aoEscolher: () => setAberto({ modal: 'editar', item: i }),
                },
                ...(i.removalId
                  ? []
                  : [
                      i.public
                        ? {
                            rotulo: 'Tornar privada',
                            Icone: Lock,
                            aoEscolher: () => void tornarPrivada(i),
                          }
                        : {
                            rotulo: 'Tornar pública',
                            Icone: Globe,
                            aoEscolher: () => setAberto({ modal: 'publicar', item: i }),
                          },
                    ]),
                {
                  rotulo: 'Apagar',
                  Icone: Trash2,
                  perigo: true,
                  aoEscolher: () => setAberto({ modal: 'apagar', item: i }),
                },
              ]}
            >
              <Salvamentos n={i.saves} />
              {i.removalId ? (
                <Button asChild size="linha">
                  <Link to={linkDaDecisao(i.removalId)}>VER MOTIVO</Link>
                </Button>
              ) : (
                <Button type="button" size="linha" onClick={() => void copiarLink(i)}>
                  <Link2 aria-hidden="true" size={15} strokeWidth={1.8} /> COPIAR LINK
                </Button>
              )}
            </CartaoDaCriacao>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-muted-foreground">{textos.vazio}</p>
      )}

      {(aberto?.modal === 'criar' || aberto?.modal === 'editar') && (
        <ModalDaCriacao
          tipo={tipo}
          criacao={aberto.modal === 'editar' ? comoCriacao(aberto.item) : undefined}
          criacoes={doSistema.map(comoCriacao)}
          aoSalvar={async (c) => {
            if (aberto.modal === 'editar') await editarItem(aberto.item.id, c)
            else await publicarItem(sistema, tipo.tipo, { ...c, public: publica })
            await recarregar()
          }}
          rodape={
            aberto.modal === 'editar' ? (
              <p className="m-0 text-[15px] leading-5 text-muted-foreground">
                Quem salvou é avisado e atualiza a cópia se quiser. As campanhas para onde ela já
                foi não mudam.
              </p>
            ) : (
              <Rotulado titulo="Quem vê" dica={publica ? `${PUBLICA} ${AUTORIA}` : PRIVADA}>
                <Escolha
                  rotulo="Quem vê"
                  valor={publica ? 'publica' : 'privada'}
                  opcoes={[
                    { valor: 'privada', rotulo: 'Privada' },
                    { valor: 'publica', rotulo: 'Pública' },
                  ]}
                  aoMudar={(v) => setPublica(v === 'publica')}
                />
              </Rotulado>
            )
          }
          onFechar={fechar}
        />
      )}
      {DoCatalogo && (
        <DoCatalogo
          aberto={aberto?.modal === 'catalogo'}
          onFechar={fechar}
          aoCriar={(c: CriacaoSalva) =>
            void tentar(
              () => publicarItem(sistema, tipo.tipo, { ...c, public: false }),
              `${c.name} está na sua oficina, privada.`,
            )
          }
        />
      )}
      {aberto?.modal === 'publicar' && (
        <ModalConfirmar
          aberto
          onFechar={fechar}
          tom="normal"
          titulo={`Tornar ${aberto.item.name} pública?`}
          texto={`${PUBLICA} ${AUTORIA}`}
          rotulo="TORNAR PÚBLICA"
          rotuloEnviando="PUBLICANDO…"
          onConfirmar={async () => {
            await mudarVisibilidade(aberto.item.id, true)
            await recarregar()
            avisar(`${aberto.item.name} agora é pública.`)
          }}
        />
      )}
      {aberto?.modal === 'apagar' && (
        <ModalConfirmar
          aberto
          onFechar={fechar}
          titulo={`Apagar ${aberto.item.name}?`}
          texto="Sai da sua oficina e o link para de funcionar. As cópias de quem salvou e as que já foram para campanhas continuam."
          rotulo="APAGAR"
          rotuloEnviando="APAGANDO…"
          onConfirmar={async () => {
            await apagarItem(aberto.item.id)
            await recarregar()
          }}
        />
      )}
    </>
  )
}
