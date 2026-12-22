import { forcaDoBond } from '../regras'
import { erroDoNome } from '../../../useCriarFicha'
import type { Remendo } from '../../../remendo'
import { SKILL_DOS_FEITICOS, vagasDeFeiticos } from '../feiticos'
import type { DadosFu } from '../dados'
import { slTotal } from '../motor'
import { heroicasDevidas, niveisNasClasses } from '../niveis'
import { TRAITS } from '../textos'
import {
  mnemosferasIniciais,
  niveisNasMnemosferas,
  temMnemosferas,
  type ModoDeTecnosferas,
} from '../techno/tecnosferas'
import { atributosCompletos, sobra, subidasDevidas, type EstadoDaCriacao } from './estado'

/** Os passos do assistente do Fabula Ultima e o que falta em cada um para liberar o "Próximo". */

export type IdDoPasso =
  | 'conceito'
  | 'atributos'
  | 'classes'
  | 'bonds'
  | 'feiticos'
  | 'natural'
  | 'atlas'
  | 'equipamento'
  | 'detalhes'
  | 'resumo'

const TODOS: { id: IdDoPasso; titulo: string }[] = [
  { id: 'conceito', titulo: 'Traços e nível' },
  { id: 'atributos', titulo: 'Atributos' },
  { id: 'classes', titulo: 'Classes' },
  { id: 'bonds', titulo: 'Laços' },
  { id: 'feiticos', titulo: 'Feitiços' },
  { id: 'natural', titulo: 'Natural Fantasy' },
  { id: 'atlas', titulo: 'Atlas' },
  { id: 'equipamento', titulo: 'Equipamento' },
  { id: 'detalhes', titulo: 'Nome e retrato' },
  { id: 'resumo', titulo: 'Resumo' },
]

/** Alguma classe dá feitiços ou Arcanos para escolher (o passo Feitiços só aparece assim). */
export const conjura = (d: DadosFu) =>
  vagasDeFeiticos(d).some((l) => l.limite > 0) ||
  slTotal(d, 'bind-and-summon') > 0 ||
  d.spells.length > 0 ||
  d.arcana.bound.length > 0

/** Alguma classe do Atlas Natural Fantasy (jardim, receitas ou comércio) está no rascunho. */
export const temClasseDoNatural = (d: DadosFu) =>
  slTotal(d, 'chloromancy') > 0 || slTotal(d, 'cooking') > 0 || slTotal(d, 'winds-of-commerce') > 0

/** Os passos que valem para o rascunho de agora (o do Natural Fantasy, só com a classe ou a regra). */
export const passosDe = (d: DadosFu, regraDeAcampamento = false, regrasDoAtlas = false) =>
  TODOS.filter(
    (p) =>
      (p.id !== 'feiticos' || conjura(d)) &&
      (p.id !== 'natural' || temClasseDoNatural(d) || regraDeAcampamento) &&
      (p.id !== 'atlas' || regrasDoAtlas),
  )

export interface PropsDoPasso {
  estado: EstadoDaCriacao
  mudar: (mudanca: Partial<EstadoDaCriacao>) => void
  /** Muda o rascunho da ficha (o mesmo remendo que os cards usam). */
  mudarDados: (remendo: Remendo<DadosFu> | ((d: DadosFu) => Remendo<DadosFu>)) => void
  /** O rascunho como os cards o veem (atributos de agora e o zenit que sobra). */
  rascunho: DadosFu
  /** Quem cria é o mestre (NPC): sem as travas de classes, feitiços e zenit. */
  mestre: boolean
  campanhaId: string
  /** A regra da mesa que libera Rare Items no equipamento inicial. */
  raroLiberado: boolean
  /** A regra da mesa das Atividades de Acampamento (Atlas Natural Fantasy). */
  regraDeAcampamento: boolean
  /** Regra da mesa Laços Iniciais (p. 230): o PJ começa com um Laço de uma só emoção. */
  lacosIniciais: boolean
  /** Peculiaridades, Poderes Zero e Armas Personalizadas ligados na mesa (Atlas High Fantasy). */
  quirks: boolean
  poderesZero: boolean
  armasPersonalizadas: boolean
  /** O modo das Tecnosferas da mesa (Atlas Techno Fantasy). */
  modoDeTecnosferas: ModoDeTecnosferas
}

/** Níveis mínimos nas três classes inatas com Tecnosferas (Atlas Techno Fantasy, p. 140). */
const NIVEL_MINIMO_DAS_INATAS = 5

/** Pendências que travam o jogador e não o mestre (NPC). */
const doJogador = (p: PropsDoPasso, falta: string[]) => (p.mestre ? [] : falta)

/** O que falta no passo (vazio: pode seguir). */
export function pendencias(id: IdDoPasso, p: PropsDoPasso): string[] {
  const { estado: e } = p
  const d = e.dados
  switch (id) {
    case 'conceito':
      return doJogador(
        p,
        TRAITS.filter(([chave]) => !d.traits[chave].trim()).map(
          ([chave, rotulo]) => `Escreva ${chave === 'theme' ? 'o' : 'a'} ${rotulo}.`,
        ),
      )
    case 'atributos': {
      const falta: string[] = []
      if (!e.perfil) falta.push('Escolha um perfil de atributos.')
      else if (!atributosCompletos(e)) falta.push('Distribua os dados do perfil.')
      const devidas = subidasDevidas(d.level)
      if (e.subidas.slice(0, devidas).filter(Boolean).length < devidas)
        falta.push(
          devidas > 1
            ? 'Escolha os atributos que sobem nos níveis 20 e 40.'
            : 'Escolha o atributo que sobe no nível 20.',
        )
      return falta
    }
    case 'classes': {
      const soma = niveisNasClasses(d)
      const falta: string[] = []
      if (temMnemosferas(p.modoDeTecnosferas)) {
        // Tecnosferas (Atlas Techno Fantasy, p. 134 e 140): exatamente três classes inatas, com pelo menos 5
        // níveis; o resto do nível pode ir para as mnemosferas iniciais (passo Atlas).
        if (d.classes.length !== 3)
          falta.push('Tenha exatamente três classes inatas (Tecnosferas).')
        if (soma < NIVEL_MINIMO_DAS_INATAS)
          falta.push(`Ponha pelo menos ${NIVEL_MINIMO_DAS_INATAS} níveis nas classes inatas.`)
        if (soma > d.level) falta.push(`Tire ${soma - d.level} níveis: passou do nível ${d.level}.`)
      } else {
        if (soma < d.level) falta.push(`Ponha os ${d.level - soma} níveis que faltam nas classes.`)
        if (soma > d.level) falta.push(`Tire ${soma - d.level} níveis: passou do nível ${d.level}.`)
        if (d.classes.length < 2) falta.push('Tenha pelo menos duas classes.')
      }
      if (d.classes.some((c) => !c.catalog && !c.name.trim())) falta.push('Dê nome à classe livre.')
      const heroicas = heroicasDevidas(d) - d.heroicSkills.length
      if (heroicas > 0)
        falta.push(
          heroicas > 1 ? `Escolha ${heroicas} poderes heroicos.` : 'Escolha o poder heroico.',
        )
      return doJogador(p, falta)
    }
    case 'bonds': {
      if (!p.lacosIniciais) return []
      const certo = d.bonds.some((b) => b.name.trim() && forcaDoBond(b) === 1)
      return doJogador(p, certo ? [] : ['Crie um Laço com nome e uma só emoção (Laços Iniciais).'])
    }
    case 'feiticos': {
      const falta = vagasDeFeiticos(d)
        .filter((l) => l.aprendidos < l.limite)
        .map((l) => {
          const n = l.limite - l.aprendidos
          return `Aprenda ${n} ${n > 1 ? 'feitiços' : 'feitiço'} de ${SKILL_DOS_FEITICOS[l.classe].nome}.`
        })
      if (slTotal(d, 'bind-and-summon') > 0 && d.arcana.bound.length === 0)
        falta.push('Vincule um Arcano (Vincular e Invocar).')
      return doJogador(p, falta)
    }
    case 'natural': {
      const falta: string[] = []
      if (slTotal(d, 'chloromancy') > 0 && d.garden.known.length < slTotal(d, 'chloromancy'))
        falta.push('Escolha as magissementes que o personagem conhece (Cloromancia).')
      if (p.regraDeAcampamento && d.camp.chosen.length < 2)
        falta.push('Escolha as duas atividades de acampamento.')
      return doJogador(p, falta)
    }
    case 'atlas': {
      const falta: string[] = []
      if (temMnemosferas(p.modoDeTecnosferas)) {
        const quantas = mnemosferasIniciais(d.level)
        if (d.technospheres.mnemospheres.length < quantas)
          falta.push(
            quantas > 1
              ? `Crie as ${quantas} mnemosferas iniciais.`
              : 'Crie a mnemosfera inicial (Tecnosferas).',
          )
        // O nível 1 da primeira mnemosfera vem de graça; o resto do nível vai para classes ou mnemosferas.
        const total = niveisNasClasses(d) + niveisNasMnemosferas(d)
        if (total < d.level + 1)
          falta.push(`Ponha os ${d.level + 1 - total} níveis que faltam nas mnemosferas.`)
        if (total > d.level + 1)
          falta.push(`Tire ${total - d.level - 1} níveis das mnemosferas ou das classes.`)
      }
      return doJogador(p, falta)
    }
    case 'equipamento': {
      const falta: string[] = []
      const s = sobra(e)
      if (s < 0) falta.push(`Devolva itens: passou ${-s} zênites do orçamento.`)
      if (!e.dinheiro) falta.push('Role o dinheiro inicial (2d6 × 10).')
      return doJogador(p, falta)
    }
    case 'detalhes': {
      const erro = erroDoNome(e.nome)
      return erro ? [erro] : []
    }
    case 'resumo':
      return []
  }
}
