import { useQueryClient } from '@tanstack/react-query'
import { useId, useState } from 'react'
import { AvisoDoFormulario } from '@/components/comum/Campos'
import { DicaInfo } from '@/features/fichas/componentes/DicaInfo'
import {
  chaveDaCampanha,
  mudarFaseDeDesenvolvimento,
  mudarOpcoesDeRegras,
  type Epoca,
  type OpcoesDeRegras,
} from '@/lib/api/campanhas'
import { mensagemDoErro } from '@/lib/api/formulario'
import {
  comFormaDeGerar,
  formaDeGerar,
  FORMAS_DE_GERAR,
  REGRA,
  type RegraOpcional,
} from '@/features/fichas/sistemas/coc/regrasDaMesa'
import { REGRAS_DO_FU } from '@/features/fichas/sistemas/fu/regrasDaMesa'
import { REGRA_ITENS_DO_GRUPO } from './itensDoGrupo'
import { REGRA_MAPAS_MENTAIS } from './mapasMentais'
import { Escolha } from '@/components/comum/Escolha'
import { CLASSES } from '@/features/fichas/sistemas/fu/classes'
import {
  CLASSES_RECOMENDADAS,
  classeExtraDaMesa,
  comClasseExtra,
  comModoDeTecnosferas,
  DICA_DO_MODO,
  MODOS_DE_TECNOSFERAS,
  modoDaMesa,
  ROTULO_DO_MODO,
} from '@/features/fichas/sistemas/fu/techno/tecnosferas'

interface RegrasDaMesaProps {
  campanhaId: string
  /** O slug do sistema: cada um mostra só as regras que usa. */
  sistema: string
  opcoes: OpcoesDeRegras
}

/** Os interruptores; `sistemas` limita a quem usa (sem ele, vale para todos). */
const REGRAS = [
  {
    chave: 'allowRolledAbilities',
    sistemas: ['dnd2024'],
    rotulo: 'Permitir rolar os atributos (4d6)',
    dica: 'O jogador pode rolar 4 dados de 6 lados e descartar o menor, seis vezes, na criação do personagem. Desligado, só o arranjo padrão e a compra de pontos.',
  },
  {
    chave: 'allowRolledHp',
    sistemas: ['dnd2024'],
    rotulo: 'Permitir rolar o PV ao subir de nível',
    dica: 'O jogador pode rolar o dado de vida do nível em vez de usar o valor fixo. Desligado, o PV só pode ser o valor fixo.',
  },
  {
    chave: 'allowHiddenRolls',
    sistemas: null,
    rotulo: 'Permitir rolagens escondidas dos jogadores',
    dica: 'O jogador pode esconder o resultado de uma rolagem da mesa e revelar depois. Você sempre vê. Desligado, as rolagens dos jogadores são sempre públicas.',
  },
] as const

/** As regras opcionais do Call of Cthulhu (chaves em `optionalRules`; presente = ligada). */
const REGRAS_DO_COC: { chave: RegraOpcional; rotulo: string; dica: string }[] = [
  {
    chave: REGRA.gastarSorte,
    rotulo: 'Gastar Sorte nos testes',
    dica: 'Depois de um fracasso, o jogador baixa o resultado com pontos de Sorte, 1 para 1 (não em Sanidade, Sorte, dano nem teste forçado). Livro, p. 99.',
  },
  {
    chave: REGRA.recuperarSorte,
    rotulo: 'Recuperar Sorte na fase de desenvolvimento',
    dica: 'Na fase de desenvolvimento, a Sorte também faz a verificação de melhoria: 1D100 acima dela soma 1D10 (até 99). Livro, p. 99.',
  },
  {
    chave: REGRA.limiteDePericia,
    rotulo: 'Limite de 75 nas perícias da criação',
    dica: 'Na criação, nenhuma perícia passa de 75 (em vez de 99). Livro, p. 48.',
  },
  {
    chave: REGRA.calejado,
    rotulo: 'Calejado pelo Mythos',
    dica: 'Quando o Mythos de Cthulhu passa da Sanidade atual, toda perda de Sanidade cai pela metade, para sempre. Livro, p. 169.',
  },
  {
    chave: REGRA.sorteConsciente,
    rotulo: 'Gastar Sorte para continuar consciente',
    dica: 'Depois de uma lesão grave com o teste de CON falhado, o investigador fica de pé gastando Sorte: 1 ponto na primeira rodada, 2 na segunda, 4, 8... Precisa do gastar Sorte ligado. Livro, p. 125.',
  },
  {
    chave: REGRA.lutaSemVencedor,
    rotulo: 'Os dois falham no Lutar: os dois se acertam',
    dica: 'No combate pedido, quando quem ataca e quem contra-ataca falham, os dois causam dano (em vez de ninguém). Não vale na esquiva nem em armas de fogo. Livro, p. 125–126.',
  },
]

/** A seção Itens do grupo na página da campanha (opcional, só no D&D e no Fabula Ultima). */
const SECAO_ITENS_DO_GRUPO = {
  chave: REGRA_ITENS_DO_GRUPO,
  rotulo: 'Seção "Itens do grupo" na campanha',
  dica: 'Mostra na página da campanha a seção Itens do grupo. No D&D: os itens que você deixa para os jogadores pegarem pela aba "Do mestre" da ficha. No Fabula Ultima: o estoque de materiais, os pedidos de fabricação e o baú de tecnosferas (cada parte com a regra dela ligada). Desligar só esconde a seção; nada se perde.',
}

/** A seção Mapas mentais na página da campanha (opcional, em todos os sistemas). */
const SECAO_MAPAS_MENTAIS = {
  chave: REGRA_MAPAS_MENTAIS,
  rotulo: 'Seção "Mapas mentais" na campanha',
  dica: 'Mostra na página da campanha a seção Mapas mentais: a mesa inteira monta os mapas junto, ao vivo. Você pode travar um mapa para os jogadores só lerem. Desligar só esconde a seção; nada se perde.',
}

/** As regras opcionais de cada sistema (chaves em `optionalRules`). */
const REGRAS_OPCIONAIS: Record<string, { chave: string; rotulo: string; dica: string }[]> = {
  dnd2024: [SECAO_MAPAS_MENTAIS, SECAO_ITENS_DO_GRUPO],
  coc: [...REGRAS_DO_COC, SECAO_MAPAS_MENTAIS],
  fu: [...REGRAS_DO_FU, SECAO_MAPAS_MENTAIS, SECAO_ITENS_DO_GRUPO],
}

const EPOCAS: { id: Epoca; rotulo: string }[] = [
  { id: '1920s', rotulo: 'Anos 1920' },
  { id: 'modern', rotulo: 'Era moderna' },
]

/** REGRAS DA MESA (só o mestre): cada interruptor salva na hora; o que já foi rolado não muda. */
export function RegrasDaMesa({ campanhaId, sistema, opcoes }: RegrasDaMesaProps) {
  const queryClient = useQueryClient()
  const prefixo = useId()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const forma = formaDeGerar(opcoes)

  const salvar = async (mudanca: Partial<OpcoesDeRegras>) => {
    setSalvando(true)
    setErro(null)
    try {
      const atualizada = await mudarOpcoesDeRegras(campanhaId, { ...opcoes, ...mudanca })
      queryClient.setQueryData(chaveDaCampanha(campanhaId), atualizada)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div className="cartao flex flex-col gap-1 p-6 max-lg:p-[18px]">
      <span className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
        REGRAS DA MESA
      </span>
      <div>
        {sistema === 'coc' && (
          <div className="cf-regra">
            <span className="cf-regra-texto" id={`${prefixo}-era`}>
              Época do jogo
              <DicaInfo texto="Muda as perícias e o dinheiro das fichas. Nos anos 1920 não existem Usar Computadores nem Eletrônica; na era moderna, sim. O que já está nas fichas não se perde." />
            </span>
            <div role="group" aria-labelledby={`${prefixo}-era`} className="bj-chips">
              {EPOCAS.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  className="bj-chip"
                  aria-pressed={(opcoes.era ?? '1920s') === e.id}
                  disabled={salvando}
                  onClick={() => (opcoes.era ?? '1920s') !== e.id && void salvar({ era: e.id })}
                >
                  {e.rotulo}
                </button>
              ))}
            </div>
          </div>
        )}
        {sistema === 'coc' && (
          <div className="cf-regra">
            <span className="cf-regra-texto" id={`${prefixo}-forma`}>
              Características na criação
              <DicaInfo
                texto={`Como o jogador gera as oito características no assistente (livro, p. 47–48). ${FORMAS_DE_GERAR.map((f) => `${f.rotulo}: ${f.dica}`).join(' ')}`}
              />
            </span>
            <div role="group" aria-labelledby={`${prefixo}-forma`} className="bj-chips">
              {FORMAS_DE_GERAR.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className="bj-chip"
                  title={f.dica}
                  aria-pressed={forma === f.id}
                  disabled={salvando}
                  onClick={() =>
                    forma !== f.id &&
                    void salvar({ optionalRules: comFormaDeGerar(opcoes.optionalRules, f.id) })
                  }
                >
                  {f.rotulo}
                </button>
              ))}
            </div>
          </div>
        )}
        {sistema === 'fu' && (
          <>
            <div className="cf-regra">
              <span className="cf-regra-texto" id={`${prefixo}-tecnosferas`}>
                Tecnosferas (Atlas Techno Fantasy)
                <DicaInfo
                  texto={`Como a mesa usa as Tecnosferas. ${MODOS_DE_TECNOSFERAS.map((m) => `${ROTULO_DO_MODO[m]}: ${DICA_DO_MODO[m]}`).join(' ')}`}
                />
              </span>
              <div role="group" aria-labelledby={`${prefixo}-tecnosferas`} className="bj-chips">
                {MODOS_DE_TECNOSFERAS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className="bj-chip"
                    title={DICA_DO_MODO[m]}
                    aria-pressed={modoDaMesa(opcoes.optionalRules) === m}
                    disabled={salvando}
                    onClick={() =>
                      modoDaMesa(opcoes.optionalRules) !== m &&
                      void salvar({ optionalRules: comModoDeTecnosferas(opcoes.optionalRules, m) })
                    }
                  >
                    {ROTULO_DO_MODO[m]}
                  </button>
                ))}
              </div>
            </div>
            {modoDaMesa(opcoes.optionalRules) !== 'off' &&
              modoDaMesa(opcoes.optionalRules) !== 'hoplo' && (
                <div className="cf-regra">
                  <span className="cf-regra-texto">
                    Classe a mais nas mnemosferas
                    <DicaInfo
                      texto={`As mnemosferas usam ${CLASSES_RECOMENDADAS.length} classes recomendadas pelo livro. Aqui você libera mais uma (o livro deixa o Arcanista de fora de propósito).`}
                    />
                  </span>
                  <Escolha
                    rotulo="Classe a mais nas mnemosferas"
                    compacta
                    valor={classeExtraDaMesa(opcoes.optionalRules) ?? ''}
                    opcoes={[
                      { valor: '', rotulo: 'Nenhuma' },
                      ...CLASSES.filter((c) => !CLASSES_RECOMENDADAS.includes(c.id)).map((c) => ({
                        valor: c.id,
                        rotulo: c.nome,
                      })),
                    ]}
                    aoMudar={(v) =>
                      void salvar({
                        optionalRules: comClasseExtra(opcoes.optionalRules, v || null),
                      })
                    }
                  />
                </div>
              )}
          </>
        )}
        {(REGRAS_OPCIONAIS[sistema] ?? []).map((r) => {
          const ligada = opcoes.optionalRules.includes(r.chave)
          return (
            <div key={r.chave} className="cf-regra">
              <span className="cf-regra-texto" id={`${prefixo}-${r.chave}`}>
                {r.rotulo}
                <DicaInfo texto={r.dica} />
              </span>
              <button
                type="button"
                role="switch"
                className="cf-chave"
                aria-checked={ligada}
                aria-labelledby={`${prefixo}-${r.chave}`}
                disabled={salvando}
                onClick={() =>
                  void salvar({
                    optionalRules: ligada
                      ? opcoes.optionalRules.filter((x) => x !== r.chave)
                      : [...opcoes.optionalRules, r.chave],
                  })
                }
              />
            </div>
          )
        })}
        {REGRAS.filter(
          (r) => !r.sistemas || (r.sistemas as readonly string[]).includes(sistema),
        ).map((r) => (
          <div key={r.chave} className="cf-regra">
            <span className="cf-regra-texto" id={`${prefixo}-${r.chave}`}>
              {r.rotulo}
              <DicaInfo texto={r.dica} />
            </span>
            <button
              type="button"
              role="switch"
              className="cf-chave"
              aria-checked={opcoes[r.chave]}
              aria-labelledby={`${prefixo}-${r.chave}`}
              disabled={salvando}
              onClick={() => void salvar({ [r.chave]: !opcoes[r.chave] })}
            />
          </div>
        ))}
      </div>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
      {sistema === 'coc' && <FaseDeDesenvolvimento campanhaId={campanhaId} opcoes={opcoes} />}
    </div>
  )
}

/**
 * Call of Cthulhu: o mestre abre a fase de desenvolvimento para a mesa (no fim de um cenário ou
 * capítulo) e cada jogador faz a sua na ficha, uma vez por fase. Abrir de novo começa outra fase.
 */
function FaseDeDesenvolvimento({
  campanhaId,
  opcoes,
}: {
  campanhaId: string
  opcoes: OpcoesDeRegras
}) {
  const queryClient = useQueryClient()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const aberta = opcoes.developmentPhase ?? null
  const mudar = async (abrir: boolean) => {
    setSalvando(true)
    setErro(null)
    try {
      const atualizada = await mudarFaseDeDesenvolvimento(campanhaId, abrir)
      queryClient.setQueryData(chaveDaCampanha(campanhaId), atualizada)
    } catch (e) {
      setErro(mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }
  return (
    <div className="cf-regra cf-fase">
      <span className="cf-regra-texto">
        Fase de desenvolvimento
        <DicaInfo texto="No fim de um cenário ou capítulo, abra a fase: cada jogador vê o aviso na ficha e rola as perícias marcadas (e a Sorte, se a regra estiver ligada), uma vez por fase. Feche quando todos terminarem. Livro, p. 94–96." />
        <span className="fx-pq">
          {aberta
            ? `Aberta em ${new Date(aberta).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}`
            : 'Fechada'}
        </span>
      </span>
      <span className="cf-fase-bt">
        <button
          type="button"
          className="bj-chip"
          disabled={salvando}
          onClick={() => void mudar(true)}
        >
          {aberta ? 'Abrir outra' : 'Abrir para a mesa'}
        </button>
        {aberta && (
          <button
            type="button"
            className="bj-chip"
            disabled={salvando}
            onClick={() => void mudar(false)}
          >
            Fechar
          </button>
        )}
      </span>
      {erro && <AvisoDoFormulario tipo="erro">{erro}</AvisoDoFormulario>}
    </div>
  )
}
