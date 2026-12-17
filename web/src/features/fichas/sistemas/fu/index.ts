import {
  Activity,
  Award,
  Backpack,
  Dices,
  Feather,
  FlaskConical,
  Heart,
  Link2,
  Scale,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  TrendingUp,
} from 'lucide-react'
import type { DefinicaoDeSistema } from '../tipos'
import { CamposDoPersonagem } from './CamposDoPersonagem'
import { Anotacoes, Atributos, Defesas, NivelEXp, Status, Traits } from './cards/Basicos'
import { Bonds } from './cards/Bonds'
import { Checks } from './cards/Checks'
import { Classes } from './cards/Classes'
import { Ataques, Equipamento } from './cards/Equipamento'
import { Inventario } from './cards/Inventario'
import { FabulaPoints, Medidas, TopoDoCelular } from './cards/Medidas'
import { dadosIniciais, lerDados, VERSAO, type DadosFu } from './dados'
import { DICAS } from './dicas'
import * as regras from './regras'
import { depoisDeRolar, invocacoes, testes } from './testes'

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
      titulo: 'Traits',
      dica: DICAS.traits,
      icone: Feather,
      Componente: Traits,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
    },
    {
      id: 'nivel',
      titulo: 'Nível e XP',
      dica: DICAS.nivel,
      icone: TrendingUp,
      Componente: NivelEXp,
      minimo: { w: 3, h: 5 },
      recolhivel: true,
    },
    {
      id: 'fabula',
      titulo: 'Fabula Points',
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
    },
    {
      id: 'checks',
      titulo: 'Checks',
      dica: DICAS.checks,
      icone: Scale,
      Componente: Checks,
      minimo: { w: 4, h: 7 },
      recolhivel: true,
    },
    {
      id: 'status',
      titulo: 'Status',
      dica: DICAS.status,
      icone: Activity,
      Componente: Status,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'medidas',
      titulo: 'HP, MP e IP',
      dica: DICAS.medidas,
      icone: Heart,
      Componente: Medidas,
      minimo: { w: 4, h: 10 },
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
    },
    {
      id: 'equipamento',
      titulo: 'Equipamento',
      dica: DICAS.equipamento,
      icone: Backpack,
      Componente: Equipamento,
      minimo: { w: 5, h: 10 },
      recolhivel: true,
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
      id: 'bonds',
      titulo: 'Bonds',
      dica: DICAS.bonds,
      icone: Link2,
      Componente: Bonds,
      minimo: { w: 4, h: 6 },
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
  layoutPadrao: [
    { i: 'traits', x: 0, y: 0, w: 5, h: 6 },
    { i: 'nivel', x: 5, y: 0, w: 4, h: 6 },
    { i: 'fabula', x: 9, y: 0, w: 3, h: 6 },
    { i: 'atributos', x: 0, y: 6, w: 8, h: 6 },
    { i: 'defesas', x: 8, y: 6, w: 4, h: 6 },
    { i: 'medidas', x: 0, y: 12, w: 5, h: 13 },
    { i: 'status', x: 5, y: 12, w: 7, h: 4 },
    { i: 'checks', x: 5, y: 16, w: 7, h: 12 },
    { i: 'bonds', x: 0, y: 25, w: 5, h: 9 },
    { i: 'anotacoes', x: 5, y: 28, w: 7, h: 6 },
    { i: 'classes', x: 0, y: 34, w: 12, h: 14 },
    { i: 'ataques', x: 0, y: 48, w: 7, h: 8 },
    { i: 'inventario', x: 7, y: 48, w: 5, h: 11 },
    { i: 'equipamento', x: 0, y: 59, w: 12, h: 16 },
  ],
  abas: [
    { id: 'personagem', rotulo: 'Personagem', cards: ['traits', 'nivel', 'fabula'] },
    { id: 'classes', rotulo: 'Classes', cards: ['classes'] },
    { id: 'atributos', rotulo: 'Atributos', cards: ['checks', 'atributos', 'status', 'defesas'] },
    { id: 'vida', rotulo: 'HP e MP', cards: ['medidas'] },
    { id: 'equipamento', rotulo: 'Equipamento', cards: ['ataques', 'equipamento', 'inventario'] },
    { id: 'bonds', rotulo: 'Bonds', cards: ['bonds'] },
    { id: 'anotacoes', rotulo: 'Anotações', cards: ['anotacoes'] },
  ],
  TopoDoCelular,
  // "Cavaleiro sem rainha · nível 5".
  resumo: (d) =>
    d.traits.identity.trim()
      ? `${d.traits.identity.trim()} · nível ${d.level}`
      : `Nível ${d.level}`,
  CamposDoPersonagem,
  testes,
  rolagem: 'fu',
  depoisDeRolar,
  invocacoes,
  calculos: regras,
  dicas: DICAS,
}
