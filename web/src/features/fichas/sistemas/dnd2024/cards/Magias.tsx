import { useState } from 'react'
import type { RegistroDoConteudo } from '@/lib/api/conteudo'
import { BotaoAdicionar, CampoDeTexto, CampoNumerico } from '../../../componentes/campos'
import { Contador } from '../../../componentes/Contador'
import { DicaInfo } from '../../../componentes/DicaInfo'
import { DaCampanha } from '../../../componentes/DaCampanha'
import { novoId, useEdicao } from '../../../componentes/edicao'
import { BotaoRemover, ListaEditavel } from '../../../componentes/ListaEditavel'
import { BotaoDeRolar } from '../../../componentes/Rolavel'
import { comSinal } from '../calculos'
import { ModalDoCatalogo } from '../catalogo/ModalDoCatalogo'
import { NomeDoCatalogo } from '../catalogo/NomeDoCatalogo'
import { ATRIBUTOS, NIVEIS_DE_MAGIA, type Atributo, type Magia } from '../dados'
import { DICAS } from '../dicas'
import { partesDaCriacao } from '../homebrew'
import { atributoDaMagia, danoDaMagia, fontesDaFicha, lerRef, magiaNaFicha } from '../motor'
import { buscar } from '../motor/catalogo'
import { ModalDeConjurar } from '../uso/Conjurar'
import { daLista, recursoGratisDe, type MagiaParaConjurar } from '../uso/magias'
import { testeDeAtaqueDeMagia, testeDeMagia } from '../testes'
import { useCriticos } from '../uso/criticos'
import { NOME_DO_ATRIBUTO, nomeDoNivelDeMagia } from '../textos'
import { useCatalogo, useDnd, useNumeros } from '../useDnd'
import { DicaDoNumero } from './DicaDoNumero'
import { Escolha } from '@/components/comum/Escolha'

export function Magias() {
  const { dados, mudarDados } = useDnd()
  const n = useNumeros()
  const numeros = n
  const cat = useCatalogo()
  const editavel = useEdicao()
  const criticos = useCriticos((s) => s.criticos)
  const [nova, setNova] = useState<{ name: string; level: number } | null>(null)
  const [doCatalogo, setDoCatalogo] = useState(false)
  const [conjurando, setConjurando] = useState<MagiaParaConjurar | null>(null)
  const sc = dados.spellcasting
  // Com `ref`, nome, nível, concentração e dano vêm do catálogo (o gravado é a reserva).
  const naFicha = sc.spells.map((m) => magiaNaFicha(m, cat, n.nivel))
  const magias = [...naFicha].sort((a, b) => a.level - b.level)
  const preparada = (m: Magia) => m.level === 0 || m.prepared || m.alwaysPrepared
  const preparadas = naFicha.filter((m) => m.level > 0 && (m.prepared || m.alwaysPrepared)).length
  const naLista = (slug: string, origem: string) =>
    sc.spells.some((m) => m.ref?.slug === slug && m.ref.origin === origem)
  const { atributo, cd, ataque, porAtributo, porClasse } = n.conjuracao
  // CD e ataque de cada magia pelo atributo da classe dela (12.11); só aparece quando difere.
  const daMagia = (m: Magia) => {
    const a = atributoDaMagia(m, dados, cat, atributo)
    return a === atributo && porClasse.length < 2 ? null : { a, ...porAtributo[a] }
  }
  const preparadasDa = (classe: string) =>
    naFicha.filter((m) => m.source === classe && m.level > 0 && m.prepared && !m.alwaysPrepared)
      .length
  const espacosDoCatalogo = n.espacos.doCatalogo
  const pacto = n.espacos.pacto

  // Magias que uma característica, espécie ou talento concede e que não estão na lista (Marca do Caçador).
  const jaNaLista = new Set(sc.spells.flatMap((m) => (m.ref ? [m.ref.slug] : [])))
  const concedidas: MagiaParaConjurar[] = cat
    ? [
        ...new Map(
          fontesDaFicha(dados, cat)
            .flatMap((f) => (f.grants?.spells ?? []).map((g) => ({ g, f })))
            .filter(({ g }) => !jaNaLista.has(g.slug))
            .map(({ g, f }) => [g.slug, { g, f }] as const),
        ).values(),
      ].flatMap(({ g, f }) => {
        const r = buscar(cat, 'spell', g.slug, g.origin ?? f.origem)
        return r
          ? [
              {
                id: `concedida:${g.slug}`,
                nome: r.name,
                nivel: r.data.level,
                concentracao: r.data.concentration,
                ritual: r.data.ritual,
                ativacao: r.data.activation,
                gratis: recursoGratisDe(dados, cat, g.slug),
              },
            ]
          : []
      })
    : []
  const concentrandoNela = (id: string) =>
    dados.concentration?.kind === 'spell' && dados.concentration.id === id

  const mudarLista = (f: (l: Magia[]) => Magia[]) =>
    mudarDados((d) => ({ spellcasting: { spells: f(d.spellcasting.spells) } }))

  const adicionar = () => {
    if (!nova?.name.trim()) return
    const magia: Magia = {
      id: novoId(),
      name: nova.name.trim(),
      level: nova.level,
      prepared: true,
      alwaysPrepared: false,
      source: '',
      concentration: false,
      damage: '',
      notes: '',
    }
    mudarLista((l) => [...l, magia])
    setNova({ name: '', level: nova.level })
  }

  const adicionarDoCatalogo = (r: RegistroDoConteudo) => {
    const m = r as RegistroDoConteudo<'spell'>
    const magia: Magia = {
      id: novoId(),
      ref: { type: 'spell', slug: m.slug, origin: m.origin },
      name: m.name,
      level: m.data.level,
      prepared: true,
      alwaysPrepared: false,
      source: '',
      concentration: m.data.concentration,
      damage: danoDaMagia(m, n.nivel),
      notes: '',
    }
    mudarLista((l) =>
      l.some((x) => x.ref?.slug === m.slug && x.ref.origin === m.origin) ? l : [...l, magia],
    )
  }

  return (
    <>
      <div className="fx-tiles fx-tiles3 num">
        <div className="ft">
          <span className="lb">
            CD
            <DicaDoNumero numeros={n} nome="CD" numero={cd} texto={DICAS.cdDeMagia} />
          </span>
          <span className="fx-val">{cd.valor}</span>
        </div>
        <div className="ft">
          <span className="lb">
            Ataque
            <DicaDoNumero
              numeros={n}
              nome="Ataque de magia"
              numero={ataque}
              sinal
              texto={DICAS.ataqueDeMagia}
            />
          </span>
          <span className="fx-val">{comSinal(ataque.valor)}</span>
        </div>
        <div className="ft">
          <span className="lb">Atributo</span>
          {/* Com a classe do catálogo, o atributo vem dela: o campo manual fica oculto. */}
          {editavel && !n.conjuracao.doCatalogo ? (
            <Escolha
              rotulo="Atributo de conjuração"
              compacta
              valor={atributo}
              opcoes={ATRIBUTOS.map((a) => ({ valor: a, rotulo: NOME_DO_ATRIBUTO[a].sigla }))}
              aoMudar={(v) => mudarDados({ manual: { spellcastingAbility: v as Atributo } })}
            />
          ) : (
            <span className="fx-val">{NOME_DO_ATRIBUTO[atributo].sigla}</span>
          )}
        </div>
      </div>
      <div className="mg-cab">
        <span className="lb">
          Espaços por nível de magia
          <DicaInfo texto={DICAS.nivelDeMagia} />
        </span>
      </div>
      {NIVEIS_DE_MAGIA.map((n, i) => {
        // Com a classe do catálogo, o máximo vem da tabela dela (ou da multiclasse).
        const max = espacosDoCatalogo ? (numeros.espacos.magia[i] ?? 0) : dados.manual.slotsMax[n]
        const slot = { max, used: Math.min(sc.slotsUsed[n], max) }
        if ((!editavel || espacosDoCatalogo) && slot.max === 0) return null
        return (
          <div
            key={n}
            className="fx-esp"
            title={espacosDoCatalogo ? numeros.espacos.origem : undefined}
          >
            <span className="lb">Nível {n}</span>
            {editavel && !espacosDoCatalogo && (
              <span className="mg-max">
                <CampoNumerico
                  className="num"
                  rotulo={`Espaços de nível ${n}`}
                  valor={slot.max}
                  min={0}
                  max={9}
                  aoMudar={(max) =>
                    mudarDados({
                      manual: { slotsMax: { [n]: max } },
                      spellcasting: { slotsUsed: { [n]: Math.min(slot.used, max) } },
                    })
                  }
                />
              </span>
            )}
            <Contador
              total={slot.max}
              usados={slot.used}
              rotulo={(i, u) => `Espaço ${i + 1} de nível ${n}${u ? ', usado' : ''}`}
              aoMudar={(used) => mudarDados({ spellcasting: { slotsUsed: { [n]: used } } })}
            />
          </div>
        )
      })}
      {pacto && (
        <div className="fx-esp" title="Magia de Pacto: recupera no descanso curto ou longo">
          <span className="lb">Pacto · nível {pacto.nivel}</span>
          <Contador
            total={pacto.quantidade}
            usados={Math.min(sc.pactSlotsUsed, pacto.quantidade)}
            rotulo={(i, u) => `Espaço de Pacto ${i + 1}${u ? ', usado' : ''}`}
            aoMudar={(used) => mudarDados({ spellcasting: { pactSlotsUsed: used } })}
          />
        </div>
      )}
      {espacosDoCatalogo && !pacto && numeros.espacos.magia.every((q) => q === 0) && (
        <p className="fx-pq">Sem espaços de magia na classe.</p>
      )}
      <div className="mg-cab">
        <span className="lb">Magias</span>
        <span className="cd-cont">
          {porClasse.some((c) => c.preparadas > 0)
            ? porClasse
                .filter((c) => c.preparadas > 0)
                .map((c) => `${c.nome} ${preparadasDa(c.classe)}/${c.preparadas}`)
                .join(' · ')
            : `${preparadas} ${preparadas === 1 ? 'preparada' : 'preparadas'}`}
        </span>
      </div>
      <ListaEditavel
        itens={magias}
        aoMudar={mudarLista}
        nome={(m) => m.name}
        vazio={<p className="fx-pq">Nenhuma magia ainda.</p>}
      >
        {(m, { mudar, remover }) => (
          <div className="fx-mag mg-l">
            <button
              type="button"
              className="fx-dot mg-prep"
              data-nivel={preparada(m) ? 2 : 0}
              disabled={!editavel || m.level === 0 || m.alwaysPrepared}
              title={
                m.level === 0
                  ? 'Truques estão sempre prontos'
                  : m.alwaysPrepared
                    ? 'Sempre preparada'
                    : m.prepared
                      ? 'Preparada'
                      : 'Não preparada'
              }

              aria-label={m.prepared ? `Desmarcar ${m.name} como preparada` : `Preparar ${m.name}`}
              onClick={() => mudar({ prepared: !m.prepared })}
            />
            <span className="fx-circ num" title={nomeDoNivelDeMagia(m.level)}>
              {m.level === 0 ? 'T' : m.level}
            </span>
            <div className="mg-n">
              {m.ref ? (
                <NomeDoCatalogo
                  className="mg-nome"
                  refDoCatalogo={m.ref}
                  nome={m.name}
                  naoEncontrado={lerRef(cat, m.ref, 'spell').naoEncontrado}
                />
              ) : (
                <CampoDeTexto
                  className="mg-nome"
                  rotulo="Nome da magia"
                  valor={m.name}
                  aoMudar={(name) => mudar({ name })}
                />
              )}
              {daMagia(m) && (
                <span className="fx-pq">
                  CD {daMagia(m)!.cd.valor} · ataque {comSinal(daMagia(m)!.ataque.valor)} (
                  {NOME_DO_ATRIBUTO[daMagia(m)!.a].sigla})
                </span>
              )}
              <CampoDeTexto
                className="fx-pq"
                rotulo={`Observações de ${m.name}`}
                placeholder="Observações (alcance, duração...)"
                valor={m.notes}
                aoMudar={(notes) => mudar({ notes })}
              />
              {editavel && (
                <span className="mg-conj">
                  <button
                    type="button"
                    className="bj-link"
                    aria-label={`Conjurar ${m.name}`}
                    onClick={() => setConjurando(daLista(m, dados, n, cat))}
                  >
                    Conjurar
                  </button>
                  {concentrandoNela(m.id) && <span className="fx-tag">concentrando</span>}
                  {/* Magia com jogada de ataque: rola o ataque (20 natural é crítico e dobra o dano). */}
                  {lerRef(cat, m.ref, 'spell').registro?.data.attack && (
                    <>
                      <span className="fx-pq">Ataque</span>
                      <BotaoDeRolar
                        teste={testeDeAtaqueDeMagia(m, n, atributoDaMagia(m, dados, cat, atributo))}
                      />
                      {criticos[m.id] && (
                        <span className="fx-tag">crítico: o dano rola em dobro</span>
                      )}
                    </>
                  )}
                </span>
              )}
              {(m.ref ? !!m.damage : editavel || m.damage) && (
                <span className="fx-com-dado mg-dano">
                  <span className="fx-pq">Dano/cura</span>
                  {m.ref ? (
                    <span className="fx-dano num">{m.damage}</span>
                  ) : (
                    <CampoDeTexto
                      caber
                      className="fx-dano num"
                      rotulo={`Dano ou cura de ${m.name}`}
                      placeholder="8d6"
                      valor={m.damage}
                      aoMudar={(damage) => mudar({ damage })}
                    />
                  )}
                  <BotaoDeRolar teste={testeDeMagia(m)} tour="ficha-dadinho" />
                </span>
              )}
            </div>
            <button
              type="button"
              className="mg-conc"
              aria-pressed={m.concentration}
              title={m.ref ? `${DICAS.concentracao} (do catálogo)` : DICAS.concentracao}
              aria-label={
                m.concentration
                  ? `Tirar a concentração de ${m.name}`
                  : `Marcar concentração em ${m.name}`
              }
              disabled={!editavel || !!m.ref}
              onClick={() => mudar({ concentration: !m.concentration })}
            >
              C
            </button>
            <BotaoRemover nome={m.name} onClick={remover} />
          </div>
        )}
      </ListaEditavel>
      {concedidas.length > 0 && (
        <>
          <div className="mg-cab">
            <span className="lb">Concedidas por características</span>
          </div>
          {concedidas.map((c) => (
            <div key={c.id} className="fx-mag mg-l">
              <span className="fx-circ num">{c.nivel === 0 ? 'T' : c.nivel}</span>
              <div className="mg-n">
                <span className="mg-nome">{c.nome}</span>
                <span className="fx-pq">Sempre preparada</span>
                {editavel && (
                  <span className="mg-conj">
                    <button type="button" className="bj-link" onClick={() => setConjurando(c)}>
                      Conjurar
                    </button>
                    {concentrandoNela(c.id) && <span className="fx-tag">concentrando</span>}
                  </span>
                )}
              </div>
            </div>
          ))}
        </>
      )}
      {conjurando && (
        <ModalDeConjurar magia={conjurando} aberto onFechar={() => setConjurando(null)} />
      )}
      {nova ? (
        <div className="ca-form">
          <input
            className="ed-in"
            placeholder="Nome da magia"
            aria-label="Nome da magia"
            autoFocus
            value={nova.name}
            onChange={(e) => setNova({ ...nova, name: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && adicionar()}
          />
          <div className="bj-chips" role="group" aria-label="Nível de magia">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                className="bj-chip"
                aria-pressed={nova.level === n}
                onClick={() => setNova({ ...nova, level: n })}
              >
                {n === 0 ? 'Truque' : n}
              </button>
            ))}
          </div>
          <div className="ca-form-pe">
            <button type="button" className="bj-link" onClick={() => setNova(null)}>
              Fechar
            </button>
            <button
              type="button"
              className="bj-link"
              disabled={!nova.name.trim()}
              onClick={adicionar}
            >
              <b>Adicionar</b>
            </button>
          </div>
        </div>
      ) : (
        <div className="ct-adicionar">
          <BotaoAdicionar onClick={() => setNova({ name: '', level: 1 })}>
            Adicionar magia
          </BotaoAdicionar>
          <BotaoAdicionar onClick={() => setDoCatalogo(true)}>Do catálogo</BotaoAdicionar>
          <DaCampanha rotulo="Magia da campanha" tipos={['spell']} partes={partesDaCriacao} />
        </div>
      )}
      <ModalDoCatalogo
        aberto={doCatalogo}
        onFechar={() => setDoCatalogo(false)}
        titulo="Magia do catálogo"
        tipos={['spell']}
        bloqueio={(i) => (naLista(i.slug, i.origin) ? 'já está na ficha' : null)}
        aoAdicionar={adicionarDoCatalogo}
      />
    </>
  )
}
