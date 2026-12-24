import {
  Activity,
  Award,
  Backpack,
  Boxes,
  Cpu,
  Search,
  Crown,
  Skull,
  Orbit,
  BookOpen,
  Clock,
  Dices,
  Feather,
  FlaskConical,
  Hammer,
  Gem,
  Heart,
  Leaf,
  Link2,
  ListChecks,
  Music,
  Scale,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Swords,
  Tent,
  TrendingUp,
  Wand2,
} from 'lucide-react'
import { tourDaFichaDoFu, tourDoNpcDoFu } from '@/features/tours/definicoes/characterFu'
import type { DefinicaoDeSistema } from '../tipos'
import { CamposDoPersonagem } from './CamposDoPersonagem'
import { AssistenteDeCriacao } from './criacao/Assistente'
import { Acampamento } from './cards/Acampamento'
import { Atlas } from './cards/Atlas'
import { Estudar } from './cards/Estudar'
import { Natural } from './cards/Natural'
import { NpcAcoes, NpcFicha, NpcMedidas, NpcTracos, NpcVilao } from './cards/Npc'
import { useFu } from './useFu'
import { Techno } from './cards/Techno'
import { Tecnosferas } from './cards/Tecnosferas'
import { Anotacoes, Atributos, Defesas, NivelEXp, Status, Traits } from './cards/Basicos'
import { Bonds } from './cards/Bonds'
import { Checks } from './cards/Checks'
import { Arcanos, Feiticos, Rituais } from './cards/Feiticos'
import { Classes } from './cards/Classes'
import { Clocks, SempreAVista } from './cards/Clocks'
import { AcoesDoConflito, Conflito } from './cards/Conflito'
import { Ataques, Equipamento } from './cards/Equipamento'
import { Inventario } from './cards/Inventario'
import { Materiais } from './cards/Materiais'
import { Projects } from './cards/Projects'
import { DicaDasMedidas, FabulaPoints, Medidas, TopoDoCelular } from './cards/Medidas'
import { dadosIniciais, VERSAO, type DadosFu } from './dados'
import { lerDados } from './nomesSalvos'
import { DICAS } from './dicas'
import { useModoDeTecnosferas, useRegraDoFu } from './atlas/useRegras'
import { REGRA_FU } from './regrasDaMesa'
import { paraBaixar } from './paraBaixar'
import * as regras from './regras'
import { depoisDeRolar, invocacoes, testes } from './testes'

/** Hook: o card "Materiais e fabricação" só aparece com a regra opcional da mesa ligada. */
function useCardsOcultosDoFu() {
  const materiais = useRegraDoFu(REGRA_FU.materials)
  const { dados } = useFu()
  const modo = useModoDeTecnosferas()
  const ocultos: string[] = []
  if (!materiais) ocultos.push('materiais')
  const temEsferas =
    dados.technospheres.mnemospheres.length > 0 || dados.technospheres.hoplospheres.length > 0
  if (modo === 'off' && !temEsferas) ocultos.push('tecnosferas')
  return ocultos
}

/** O NPC simplificado e o Vilão (passo 18): os cards, o layout padrão e as abas. */
const NPC = {
  cards: [
    {
      id: 'npc',
      titulo: 'NPC',
      dica: DICAS.npc,
      icone: Skull,
      Componente: NpcFicha,
      minimo: { w: 6, h: 14 },
      recolhivel: true,
      tour: 'fu-npc',
    },
    {
      id: 'tracos',
      titulo: 'Traços e espécie',
      dica: DICAS.tracosDoNpc,
      icone: Feather,
      Componente: NpcTracos,
      minimo: { w: 4, h: 10 },
      recolhivel: true,
    },
    {
      id: 'vilao',
      titulo: 'Vilão e Pontos de Ultima',
      dica: DICAS.vilao,
      icone: Crown,
      Componente: NpcVilao,
      minimo: { w: 4, h: 9 },
      recolhivel: true,
      tour: 'fu-vilao',
    },
    {
      id: 'medidas',
      titulo: 'PV e PM',
      dica: DICAS.medidas,
      icone: Heart,
      Componente: NpcMedidas,
      minimo: { w: 4, h: 7 },
      recolhivel: true,
      tour: 'fu-medidas',
    },
    {
      id: 'acoes',
      titulo: 'Ataques e feitiços',
      dica: DICAS.acoesDoNpc,
      icone: Swords,
      Componente: NpcAcoes,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
      tour: 'fu-acoes-npc',
    },
    {
      id: 'status',
      titulo: 'Condições',
      dica: DICAS.status,
      icone: Activity,
      Componente: Status,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'conflito',
      titulo: 'Conflito',
      dica: DICAS.conflito,
      icone: ShieldAlert,
      Componente: Conflito,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
      tour: 'fu-conflito',
    },
    {
      id: 'atributos',
      titulo: 'Atributos',
      dica: DICAS.atributos,
      icone: Dices,
      Componente: Atributos,
      minimo: { w: 6, h: 5 },
      recolhivel: true,
    },
    {
      id: 'defesas',
      titulo: 'Defesas',
      dica: DICAS.defesas,
      icone: Shield,
      Componente: Defesas,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'checks',
      titulo: 'Testes',
      dica: DICAS.checks,
      icone: Scale,
      Componente: Checks,
      minimo: { w: 4, h: 7 },
      recolhivel: true,
    },
    {
      id: 'clocks',
      titulo: 'Relógios',
      dica: DICAS.clocks,
      icone: Clock,
      Componente: Clocks,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
      tour: 'fu-clocks',
    },
    {
      id: 'anotacoes',
      titulo: 'Anotações',
      dica: DICAS.anotacoes,
      icone: ScrollText,
      Componente: Anotacoes,
      minimo: { w: 4, h: 5 },
      recolhivel: true,
    },
  ],
  layoutPadrao: [
    { i: 'npc', x: 0, y: 0, w: 6, h: 16 },
    { i: 'tracos', x: 0, y: 16, w: 6, h: 12 },
    { i: 'anotacoes', x: 0, y: 28, w: 6, h: 6 },
    { i: 'medidas', x: 6, y: 0, w: 6, h: 8 },
    { i: 'vilao', x: 6, y: 8, w: 6, h: 11 },
    { i: 'acoes', x: 6, y: 19, w: 6, h: 10 },
    { i: 'status', x: 6, y: 29, w: 6, h: 4 },
    { i: 'defesas', x: 6, y: 33, w: 6, h: 5 },
    { i: 'conflito', x: 0, y: 38, w: 6, h: 16 },
    { i: 'atributos', x: 6, y: 38, w: 6, h: 6 },
    { i: 'checks', x: 6, y: 44, w: 6, h: 14 },
    { i: 'clocks', x: 0, y: 54, w: 6, h: 9 },
  ],
  abas: [
    { id: 'npc', rotulo: 'NPC', cards: ['npc', 'tracos', 'anotacoes'] },
    { id: 'vilao', rotulo: 'Vilão', cards: ['vilao', 'medidas', 'acoes'] },
    {
      id: 'conflito',
      rotulo: 'Conflito',
      cards: ['status', 'defesas', 'conflito', 'atributos', 'checks', 'clocks'],
    },
  ],
  tour: tourDoNpcDoFu,
}

/** Fabula Ultima: a definição que a página da ficha usa quando a campanha é `fu`. */
export const fu: DefinicaoDeSistema<DadosFu, typeof regras> = {
  slug: 'fu',
  nome: 'Fabula Ultima',
  versao: VERSAO,
  lerDados,
  dadosIniciais,
  cards: [
    {
      id: 'traits',
      titulo: 'Traços',
      dica: DICAS.traits,
      icone: Feather,
      Componente: Traits,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
    },
    {
      id: 'nivel',
      titulo: 'Nível e EXP',
      dica: DICAS.nivel,
      icone: TrendingUp,
      Componente: NivelEXp,
      minimo: { w: 3, h: 5 },
      recolhivel: true,
    },
    {
      id: 'fabula',
      titulo: 'Pontos de Fabula',
      dica: DICAS.fabula,
      icone: Sparkles,
      Componente: FabulaPoints,
      minimo: { w: 2, h: 3 },
      recolhivel: true,
    },
    {
      id: 'atributos',
      titulo: 'Atributos',
      dica: DICAS.atributos,
      icone: Dices,
      Componente: Atributos,
      minimo: { w: 6, h: 5 },
      recolhivel: true,
      tour: 'fu-atributos',
    },
    {
      id: 'checks',
      titulo: 'Testes',
      dica: DICAS.checks,
      icone: Scale,
      Componente: Checks,
      minimo: { w: 4, h: 7 },
      recolhivel: true,
      tour: 'fu-checks',
    },
    {
      id: 'status',
      titulo: 'Condições',
      dica: DICAS.status,
      icone: Activity,
      Componente: Status,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'medidas',
      titulo: 'PV, PM e PI',
      dica: DICAS.medidas,
      Dica: DicaDasMedidas,
      icone: Heart,
      Componente: Medidas,
      minimo: { w: 4, h: 10 },
      recolhivel: true,
      tour: 'fu-medidas',
    },
    {
      id: 'conflito',
      titulo: 'Conflito',
      dica: DICAS.conflito,
      icone: ShieldAlert,
      Componente: Conflito,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
      tour: 'fu-conflito',
    },
    {
      id: 'estudar',
      titulo: 'Estudar um NPC',
      dica: DICAS.estudar,
      icone: Search,
      Componente: Estudar,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
    },
    {
      id: 'acoes',
      titulo: 'Ações de conflito',
      dica: DICAS.acoes,
      icone: ListChecks,
      Componente: AcoesDoConflito,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'defesas',
      titulo: 'Defesas',
      dica: DICAS.defesas,
      icone: Shield,
      Componente: Defesas,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'classes',
      titulo: 'Classes',
      dica: DICAS.classes,
      icone: Award,
      Componente: Classes,
      minimo: { w: 5, h: 8 },
      recolhivel: true,
      tour: 'fu-classes',
    },
    {
      id: 'equipamento',
      titulo: 'Equipamento',
      dica: DICAS.equipamento,
      icone: Backpack,
      Componente: Equipamento,
      minimo: { w: 5, h: 10 },
      recolhivel: true,
      tour: 'fu-equipamento',
    },
    {
      id: 'ataques',
      titulo: 'Ataques',
      dica: DICAS.ataques,
      icone: Swords,
      Componente: Ataques,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
    },
    {
      id: 'inventario',
      titulo: 'Inventário',
      dica: DICAS.inventario,
      icone: FlaskConical,
      Componente: Inventario,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'feiticos',
      titulo: 'Feitiços',
      dica: DICAS.feiticos,
      icone: Wand2,
      Componente: Feiticos,
      minimo: { w: 5, h: 8 },
      recolhivel: true,
      tour: 'fu-feiticos',
    },
    {
      id: 'rituais',
      titulo: 'Rituais',
      dica: DICAS.rituais,
      icone: BookOpen,
      Componente: Rituais,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'arcanos',
      titulo: 'Arcanos',
      dica: DICAS.arcanos,
      icone: Gem,
      Componente: Arcanos,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'bonds',
      titulo: 'Laços',
      dica: DICAS.bonds,
      icone: Link2,
      Componente: Bonds,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
      tour: 'fu-bonds',
    },
    {
      id: 'clocks',
      titulo: 'Relógios',
      dica: DICAS.clocks,
      icone: Clock,
      Componente: Clocks,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
      tour: 'fu-clocks',
    },
    {
      id: 'projects',
      titulo: 'Projetos',
      dica: DICAS.projects,
      icone: Hammer,
      Componente: Projects,
      minimo: { w: 5, h: 10 },
      recolhivel: true,
    },
    {
      id: 'atlas',
      titulo: 'Atlas High Fantasy',
      dica: DICAS.atlas,
      icone: Music,
      Componente: Atlas,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'natural',
      titulo: 'Atlas Natural Fantasy',
      dica: DICAS.natural,
      icone: Leaf,
      Componente: Natural,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'techno',
      titulo: 'Atlas Techno Fantasy',
      dica: DICAS.techno,
      icone: Cpu,
      Componente: Techno,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'tecnosferas',
      titulo: 'Tecnosferas',
      dica: DICAS.tecnosferas,
      icone: Orbit,
      Componente: Tecnosferas,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'acampamento',
      titulo: 'Atividades de Acampamento',
      dica: DICAS.acampamento,
      icone: Tent,
      Componente: Acampamento,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'materiais',
      titulo: 'Materiais e fabricação',
      dica: DICAS.materiais,
      icone: Boxes,
      Componente: Materiais,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'anotacoes',
      titulo: 'Anotações',
      dica: DICAS.anotacoes,
      icone: ScrollText,
      Componente: Anotacoes,
      minimo: { w: 4, h: 5 },
      recolhivel: true,
    },
  ],
  // Na ordem da ficha oficial: página 1 em duas colunas (esquerda e direita), depois a magia e,
  // no fim, os cards que só o site tem.
  layoutPadrao: [
    // Página 1, esquerda.
    { i: 'traits', x: 0, y: 0, w: 6, h: 7 },
    { i: 'bonds', x: 0, y: 7, w: 6, h: 9 },
    { i: 'fabula', x: 0, y: 16, w: 6, h: 6 },
    { i: 'nivel', x: 0, y: 22, w: 6, h: 7 },
    { i: 'equipamento', x: 0, y: 29, w: 6, h: 20 },
    { i: 'ataques', x: 0, y: 49, w: 6, h: 8 },
    { i: 'inventario', x: 0, y: 57, w: 6, h: 11 },
    { i: 'anotacoes', x: 0, y: 68, w: 6, h: 6 },
    // Página 1, direita.
    { i: 'atributos', x: 6, y: 0, w: 6, h: 6 },
    { i: 'status', x: 6, y: 6, w: 6, h: 4 },
    { i: 'medidas', x: 6, y: 10, w: 6, h: 13 },
    { i: 'defesas', x: 6, y: 23, w: 6, h: 6 },
    { i: 'classes', x: 6, y: 29, w: 6, h: 14 },
    // Páginas 2 e 3.
    { i: 'feiticos', x: 6, y: 43, w: 6, h: 18 },
    { i: 'rituais', x: 6, y: 61, w: 6, h: 16 },
    { i: 'arcanos', x: 0, y: 78, w: 6, h: 16 },
    // Só do site.
    { i: 'checks', x: 6, y: 77, w: 6, h: 14 },
    { i: 'acoes', x: 6, y: 91, w: 6, h: 16 },
    { i: 'estudar', x: 0, y: 166, w: 6, h: 9 },
    { i: 'conflito', x: 0, y: 94, w: 6, h: 16 },
    { i: 'clocks', x: 6, y: 107, w: 6, h: 9 },
    { i: 'projects', x: 0, y: 110, w: 6, h: 18 },
    { i: 'atlas', x: 6, y: 116, w: 6, h: 16 },
    { i: 'natural', x: 0, y: 128, w: 6, h: 18 },
    { i: 'acampamento', x: 6, y: 132, w: 6, h: 14 },
    { i: 'materiais', x: 0, y: 146, w: 6, h: 20 },
    { i: 'techno', x: 6, y: 128, w: 6, h: 18 },
    { i: 'tecnosferas', x: 6, y: 146, w: 6, h: 20 },
  ],
  abas: [
    { id: 'personagem', rotulo: 'Personagem', cards: ['traits', 'bonds', 'fabula', 'nivel'] },
    { id: 'atributos', rotulo: 'Atributos', cards: ['atributos', 'status', 'defesas', 'checks'] },
    {
      id: 'vida',
      rotulo: 'PV e conflito',
      cards: ['medidas', 'conflito', 'acoes', 'estudar', 'clocks', 'acampamento'],
    },
    {
      id: 'classes',
      rotulo: 'Classes',
      cards: ['classes', 'atlas', 'natural', 'techno', 'tecnosferas', 'projects'],
    },
    {
      id: 'equipamento',
      rotulo: 'Equipamento',
      cards: ['equipamento', 'ataques', 'inventario', 'materiais'],
    },
    { id: 'magia', rotulo: 'Magia', cards: ['feiticos', 'rituais', 'arcanos'] },
    { id: 'anotacoes', rotulo: 'Anotações', cards: ['anotacoes'] },
  ],
  TopoDoCelular,
  SempreAVista,
  variante: (d) => (d.kind === 'npc' ? NPC : null),
  // "Cavaleiro sem rainha · nível 5".
  resumo: (d) =>
    d.traits.identity.trim()
      ? `${d.traits.identity.trim()} · nível ${d.level}`
      : `Nível ${d.level}`,
  CamposDoPersonagem,
  paraBaixar,
  folha: () => import('./folha').then((m) => m.desenharFolha),
  AssistenteDeCriacao,
  testes,
  rolagem: 'fu',
  depoisDeRolar,
  invocacoes,
  useCardsOcultos: useCardsOcultosDoFu,
  calculos: regras,
  dicas: DICAS,
  tour: tourDaFichaDoFu,
}
