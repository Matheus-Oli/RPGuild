import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { avisar } from '@/lib/avisos'
import { BotaoAdicionar, CampoDeTexto, TextoLongo } from '../../../componentes/campos'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { Rolavel } from '../../../componentes/Rolavel'
import { useRolarNaFicha } from '../../../rolagens/contexto'
import {
  CUSTOS,
  custosDoFeitico,
  NOME_DO_CUSTO,
  pagarConjuracao,
  recuperarPm,
  textoDosCustos,
} from '../combate'
import type { Feitico } from '../dados'
import {
  feiticoParaAFicha,
  FEITICOS_DO_CATALOGO,
  NOME_DO_GRUPO_DE_FEITICOS,
  type GrupoDeFeiticos,
} from '../feiticos'
import { opcoesDaCampanha } from '../../../homebrew'
import { feiticoDaCriacao, useHomebrewDaFicha } from '../homebrew'
import { perderSanidade, pmAtual, pmMaximo } from '../regras'
import { testeDeCaracteristica, testeDeConjurar } from '../testes'
import { useCoc } from '../useCoc'
import { Escolha } from '@/components/comum/Escolha'

const GRUPOS = Object.keys(NOME_DO_GRUPO_DE_FEITICOS) as GrupoDeFeiticos[]

function AdicionarFeitico({ aoEscolher }: { aoEscolher: (f: Feitico) => void }) {
  const daCampanha = useHomebrewDaFicha('spell')
  if (!useEdicao()) return null
  return (
    <Escolha
      rotulo="Adicionar feitiço"
      acao
      compacta
      placeholder={daCampanha.length ? 'Adicionar feitiço…' : 'Adicionar feitiço do livro…'}
      className="coc-adicionar"
      valor=""
      opcoes={[
        ...opcoesDaCampanha(daCampanha),
        ...GRUPOS.flatMap((g) =>
          FEITICOS_DO_CATALOGO.filter((f) => f.grupo === g).map((f) => ({
            valor: f.slug,
            rotulo: f.nome,
            grupo: NOME_DO_GRUPO_DE_FEITICOS[g],
          })),
        ),
      ]}
      aoMudar={(slug) => {
        const c = daCampanha.find((x) => x.id === slug)
        const f = FEITICOS_DO_CATALOGO.find((x) => x.slug === slug)
        if (c) aoEscolher(feiticoDaCriacao(c))
        else if (f) aoEscolher({ id: novoId(), ...feiticoParaAFicha(f) })
      }}
    />
  )
}

/** O que a conjuração custou, para o aviso ("−8 PM, −3 SAN"). */
function textoDoPagamento(p: { pm: number; san: number; pod: number; pv: number }) {
  return [
    p.pm ? `−${p.pm} PM` : '',
    p.pv ? `−${p.pv} PV (faltou PM)` : '',
    p.san ? `−${p.san} SAN` : '',
    p.pod ? `−${p.pod} POD` : '',
  ]
    .filter(Boolean)
    .join(', ')
}

function LinhaDoFeitico({
  f,
  mudar,
  remover,
}: {
  f: Feitico
  mudar: (r: Partial<Feitico>) => void
  remover: () => void
}) {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  const { podeRolar, rolar } = useRolarNaFicha()
  const [aberto, setAberto] = useState(false)
  const [conjurando, setConjurando] = useState(false)
  const custos = custosDoFeitico(f)
  const nome = f.name || 'feitiço'
  const teste = testeDeConjurar(f)
  const pod = testeDeCaracteristica(dados, 'pow')

  const conjurar = async () => {
    if (!custos) {
      avisar('Algum custo não está num formato que dá para ler: use um número ou 1d6.', 'erro')
      return
    }
    if (teste) {
      // Os custos com dado: o servidor rola, e a ficha paga quando os dados caem.
      setConjurando(true)
      try {
        await rolar(teste)
      } finally {
        setConjurando(false)
      }
      return
    }
    const pago = pagarConjuracao(dados, f, [], perderSanidade)
    if (!pago) return
    mudarDados(pago.remendo)
    avisar(`${nome}: ${textoDoPagamento(pago) || 'sem custo'}.`, 'ok')
  }

  return (
    <div className="coc-feitico">
      <div className="coc-arma-topo">
        <CampoDeTexto
          className="fx-nome"
          rotulo="Nome do feitiço"
          placeholder="Nome"
          valor={f.name}
          maxLength={60}
          aoMudar={(name) => mudar({ name })}
        />
        {podeRolar && (
          <button
            type="button"
            className="coc-botao"
            disabled={conjurando}
            title={`Paga ${textoDosCustos(f) || 'nada'}${teste ? ' (o servidor rola os dados)' : ''}`}
            onClick={() => void conjurar()}
          >
            <Sparkles aria-hidden="true" size={13} /> CONJURAR
          </button>
        )}
        <BotaoRemover nome={nome} onClick={remover} />
      </div>
      <div className="coc-arma-numeros num">
        {CUSTOS.map((c) => (
          <span key={c} className="coc-arma-campo">
            <span className="lb">{NOME_DO_CUSTO[c]}</span>
            <CampoDeTexto
              rotulo={`Custo em ${NOME_DO_CUSTO[c]} de ${nome}`}
              placeholder="—"
              valor={f[c]}
              maxLength={12}
              aria-invalid={custos ? undefined : true}
              aoMudar={(v) => mudar({ [c]: v })}
            />
          </span>
        ))}
        <span className="coc-arma-campo coc-feitico-tempo">
          <span className="lb">Tempo</span>
          <CampoDeTexto
            rotulo={`Tempo de conjuração de ${nome}`}
            placeholder="1 rodada"
            valor={f.castingTime}
            maxLength={60}
            aoMudar={(castingTime) => mudar({ castingTime })}
          />
        </span>
      </div>
      <p className="fx-pq coc-feitico-resumo">{f.summary}</p>
      <div className="coc-arma-linha">
        {!f.cast && (
          <Rolavel
            teste={{ ...pod, label: `Primeira conjuração · ${nome}`, dificuldade: 'hard' }}
            className="bj-link"
          >
            Primeira vez: POD Difícil
          </Rolavel>
        )}
        <button type="button" className="bj-link" onClick={() => setAberto((a) => !a)}>
          {aberto ? 'Esconder texto' : f.notes ? 'Ver texto' : editavel ? 'Colar texto' : ''}
        </button>
      </div>
      {aberto && (
        <TextoLongo
          rotulo={`Texto de ${nome}`}
          placeholder="Cole aqui o texto do feitiço (do livro, do mestre, das suas anotações)."
          valor={f.notes}
          aoMudar={(notes) => mudar({ notes })}
        />
      )}
      {aberto && editavel && (
        <TextoLongo
          rotulo={`Resumo de ${nome}`}
          placeholder="Resumo do efeito"
          valor={f.summary}
          aoMudar={(summary) => mudar({ summary })}
        />
      )}
    </div>
  )
}

export function Magias() {
  const { dados, mudarDados } = useCoc()
  const editavel = useEdicao()
  const mudarLista = (f: (l: Feitico[]) => Feitico[]) =>
    mudarDados((d) => ({ spells: f(d.spells) }))
  const pm = pmAtual(dados)
  const max = pmMaximo(dados)
  return (
    <>
      <div className="coc-armadura">
        <span className="lb">
          Pontos de Magia
          <DicaInfo texto="Conjurar gasta PM; o que faltar sai dos PV. Os PM voltam 1 por hora. A primeira conjuração de um feitiço pede um teste de POD Difícil; falhou, pode forçar (paga de novo, e se o forçado falhar o feitiço funciona, mas o custo é multiplicado por 1D6)." />
        </span>
        <b className="num">
          {pm} <span className="coc-de">/ {max}</span>
        </b>
        {editavel && pm < max && (
          <button
            type="button"
            className="bj-link"
            onClick={() => mudarDados((d) => recuperarPm(d, 1, max))}
          >
            Passou uma hora (+1 PM)
          </button>
        )}
      </div>
      <ListaEditavel
        itens={dados.spells}
        aoMudar={mudarLista}
        nome={(f) => f.name}
        vazio={
          <p className="fx-pq">
            Nenhum feitiço. Investigadores costumam aprender feitiços em tomos do Mythos, durante a
            campanha.
          </p>
        }
      >
        {(f, { mudar, remover }) => <LinhaDoFeitico f={f} mudar={mudar} remover={remover} />}
      </ListaEditavel>
      <div className="coc-adicionar-linha">
        <AdicionarFeitico aoEscolher={(f) => mudarLista((l) => [...l, f])} />
        {editavel && (
          <BotaoAdicionar
            onClick={() =>
              mudarLista((l) => [
                ...l,
                {
                  id: novoId(),
                  catalog: '',
                  name: '',
                  mp: '',
                  san: '',
                  pow: '',
                  castingTime: '',
                  summary: '',
                  notes: '',
                  cast: false,
                },
              ])
            }
          >
            Feitiço personalizado
          </BotaoAdicionar>
        )}
      </div>
    </>
  )
}
