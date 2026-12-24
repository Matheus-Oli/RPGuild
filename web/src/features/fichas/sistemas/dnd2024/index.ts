import {
  Backpack,
  BookOpen,
  Coins,
  Dumbbell,
  Eye,
  Gauge,
  Heart,
  Languages,
  PawPrint,
  ScrollText,
  Shield,
  ShieldAlert,
  Sparkles,
  Star,
  Swords,
  Target,
} from 'lucide-react'
import type { DefinicaoDeSistema } from '../tipos'
import { calculos } from './calculos'
import { paraBaixar } from './paraBaixar'
import { CamposDoPersonagem } from './CamposDoPersonagem'
import { Ataques } from './cards/Ataques'
import { Atributos, Combate, Pericias, Salvaguardas, Sentidos } from './cards/Basicos'
import { CondicoesEDefesas } from './cards/CondicoesEDefesas'
import { CargaNoCabecalho, Inventario, Moedas } from './cards/Inventario'
import { Magias } from './cards/Magias'
import { Caracteristicas, Companheiros, PersonagemEAnotacoes } from './cards/Personagem'
import { PontosDeVida, TopoDoCelular } from './cards/PontosDeVida'
import { Proficiencias } from './cards/Proficiencias'
import { Recursos } from './cards/Recursos'
import { AssistenteDeCriacao } from './criacao/Assistente'
import { dadosIniciais, lerDados, VERSAO, type DadosDnd2024 } from './dados'
import { DICAS } from './dicas'
import { AcoesDoPersonagem } from './uso/AcoesDoPersonagem'
import { testes } from './testes'
import { useCatalogoDaFicha } from './useCatalogoDaFicha'

/** D&D 2024: a definição que a página da ficha usa quando a campanha é `dnd2024`. */
export const dnd2024: DefinicaoDeSistema<DadosDnd2024, typeof calculos> = {
  slug: 'dnd2024',
  nome: 'D&D 2024',
  versao: VERSAO,
  lerDados,
  dadosIniciais,
  cards: [
    {
      id: 'atributos',
      titulo: 'Atributos',
      dica: DICAS.atributos,
      icone: Dumbbell,
      Componente: Atributos,
      minimo: { w: 6, h: 5 },
      recolhivel: true,
    },
    {
      id: 'pv',
      titulo: 'Pontos de vida',
      dica: DICAS.pv,
      icone: Heart,
      Componente: PontosDeVida,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
      tour: 'ficha-pv',
    },
    {
      id: 'combate',
      titulo: 'Combate',
      dica: DICAS.combate,
      icone: Shield,
      Componente: Combate,
      minimo: { w: 6, h: 5 },
      recolhivel: true,
    },
    {
      id: 'recursos',
      titulo: 'Recursos',
      dica: DICAS.recursos,
      icone: Gauge,
      Componente: Recursos,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'sentidos',
      titulo: 'Sentidos',
      dica: DICAS.sentidos,
      icone: Eye,
      Componente: Sentidos,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
    },
    {
      id: 'estado',
      titulo: 'Condições e defesas',
      dica: DICAS.condicoes,
      icone: ShieldAlert,
      Componente: CondicoesEDefesas,
      minimo: { w: 5, h: 6 },
      recolhivel: true,
    },
    {
      id: 'salvas',
      titulo: 'Salvaguardas',
      dica: DICAS.salvaguardas,
      icone: Target,
      Componente: Salvaguardas,
      minimo: { w: 3, h: 7 },
      recolhivel: true,
    },
    {
      id: 'pericias',
      titulo: 'Perícias',
      dica: DICAS.pericias,
      icone: Star,
      Componente: Pericias,
      minimo: { w: 3, h: 6 },
      recolhivel: true,
    },
    {
      id: 'acoes',
      titulo: 'Ataques e ações',
      dica: DICAS.acoes,
      icone: Swords,
      Componente: Ataques,
      minimo: { w: 4, h: 5 },
      recolhivel: true,
    },
    {
      id: 'profs',
      titulo: 'Proficiências e idiomas',
      dica: DICAS.proficiencias,
      icone: Languages,
      Componente: Proficiencias,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'magias',
      titulo: 'Magias',
      dica: DICAS.magias,
      icone: Sparkles,
      Componente: Magias,
      minimo: { w: 4, h: 5 },
      recolhivel: true,
    },
    {
      id: 'inventario',
      titulo: 'Inventário',
      dica: DICAS.inventario,
      icone: Backpack,
      Componente: Inventario,
      NoCabecalho: CargaNoCabecalho,
      minimo: { w: 4, h: 5 },
      recolhivel: true,
    },
    {
      id: 'moedas',
      titulo: 'Moedas',
      dica: DICAS.moedas,
      icone: Coins,
      Componente: Moedas,
      minimo: { w: 3, h: 3 },
      recolhivel: true,
    },
    {
      id: 'caract',
      titulo: 'Características',
      dica: DICAS.caracteristicas,
      icone: BookOpen,
      Componente: Caracteristicas,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'anot',
      titulo: 'Personagem e anotações',
      dica: DICAS.personagem,
      icone: ScrollText,
      Componente: PersonagemEAnotacoes,
      minimo: { w: 3, h: 5 },
      recolhivel: true,
    },
    {
      id: 'extras',
      titulo: 'Companheiros',
      dica: DICAS.companheiros,
      icone: PawPrint,
      Componente: Companheiros,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
  ],
  // O mesmo do protótipo (Moedas, que lá ficava dentro do Inventário, entra logo acima dele).
  layoutPadrao: [
    { i: 'atributos', x: 0, y: 0, w: 7, h: 5 },
    { i: 'pv', x: 7, y: 0, w: 5, h: 6 },
    { i: 'combate', x: 0, y: 5, w: 7, h: 5 },
    { i: 'sentidos', x: 7, y: 6, w: 5, h: 9 },
    { i: 'estado', x: 0, y: 10, w: 7, h: 10 },
    { i: 'salvas', x: 0, y: 20, w: 3, h: 7 },
    { i: 'pericias', x: 3, y: 20, w: 4, h: 15 },
    { i: 'acoes', x: 7, y: 15, w: 5, h: 9 },
    { i: 'profs', x: 0, y: 27, w: 3, h: 8 },
    { i: 'magias', x: 7, y: 24, w: 5, h: 9 },
    { i: 'moedas', x: 0, y: 35, w: 7, h: 3 },
    { i: 'inventario', x: 0, y: 38, w: 7, h: 9 },
    { i: 'caract', x: 7, y: 33, w: 5, h: 10 },
    { i: 'anot', x: 0, y: 47, w: 7, h: 8 },
    { i: 'extras', x: 7, y: 43, w: 5, h: 7 },
    { i: 'recursos', x: 7, y: 50, w: 5, h: 7 },
  ],
  abas: [
    { id: 'atributos', rotulo: 'Atributos', cards: ['atributos', 'salvas', 'sentidos'] },
    { id: 'pericias', rotulo: 'Perícias', cards: ['pericias'] },
    { id: 'acoes', rotulo: 'Ações', cards: ['combate', 'acoes', 'recursos', 'estado', 'pv'] },
    { id: 'magias', rotulo: 'Magias', cards: ['magias'] },
    { id: 'inventario', rotulo: 'Inventário', cards: ['inventario', 'moedas'] },
    { id: 'personagem', rotulo: 'Personagem', cards: ['caract', 'profs', 'anot', 'extras'] },
  ],
  TopoDoCelular,
  // "Elfo · Guerreiro 3 / Mago 2 · Soldado".
  resumo: (d) => {
    const { speciesText, backgroundText, classes } = d.identity
    const comNome = classes.filter((c) => c.name.trim())
    const nivel = classes.reduce((t, c) => t + c.level, 0)
    const daClasse = comNome.map((c) => `${c.name.trim()} ${c.level}`).join(' / ')
    return (
      [speciesText.trim(), daClasse, backgroundText.trim()].filter(Boolean).join(' · ') ||
      `Nível ${nivel}`
    )
  },

  AcoesDoCabecalho: AcoesDoPersonagem,
  CamposDoPersonagem,
  paraBaixar,
  folha: () => import('./folha').then((m) => m.desenharFolha),
  AssistenteDeCriacao,
  testes,
  useCatalogo: useCatalogoDaFicha,
  calculos,
  dicas: DICAS,
}
