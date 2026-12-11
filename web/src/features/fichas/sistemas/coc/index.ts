import {
  BookOpen,
  Brain,
  Briefcase,
  Crosshair,
  Coins,
  Dumbbell,
  Heart,
  ListChecks,
  ScrollText,
  Sparkles,
  Swords,
  Wrench,
} from 'lucide-react'
import type { DefinicaoDeSistema } from '../tipos'
import { CamposDoPersonagem } from './CamposDoPersonagem'
import { AssistenteDeCriacao } from './criacao/Assistente'
import { Caracteristicas, Combate, SorteEMagia, TopoDoCelular } from './cards/Basicos'
import { Armas } from './cards/Armas'
import { Magias } from './cards/Magias'
import { PontosDeVida, Sanidade } from './cards/Saude'
import { OutrasPericias, Pericias } from './cards/Pericias'
import { AntecedentesEAnotacoes, Financas, Pertences } from './cards/Personagem'
import { dadosIniciais, lerDados, VERSAO, type DadosCoc } from './dados'
import { DICAS } from './dicas'
import * as regras from './regras'
import { REGRA, temRegra } from './regrasDaMesa'
import { depoisDeRolar, testes } from './testes'

/** Call of Cthulhu (7ª edição): a definição que a página da ficha usa quando a campanha é `coc`. */
export const coc: DefinicaoDeSistema<DadosCoc, typeof regras> = {
  slug: 'coc',
  nome: 'Call of Cthulhu',
  versao: VERSAO,
  lerDados,
  dadosIniciais,
  cards: [
    {
      id: 'caracteristicas',
      titulo: 'Características',
      dica: DICAS.caracteristicas,
      icone: Dumbbell,
      Componente: Caracteristicas,
      minimo: { w: 6, h: 5 },
      recolhivel: true,
    },
    {
      id: 'pv',
      titulo: 'Pontos de vida',
      dica: DICAS.pv,
      icone: Heart,
      Componente: PontosDeVida,
      minimo: { w: 3, h: 8 },
      recolhivel: true,
    },
    {
      id: 'sanidade',
      titulo: 'Sanidade',
      dica: DICAS.sanidade,
      icone: Brain,
      Componente: Sanidade,
      minimo: { w: 3, h: 9 },
      recolhivel: true,
    },
    {
      id: 'sorte',
      titulo: 'Sorte e magia',
      dica: DICAS.sorte,
      icone: Sparkles,
      Componente: SorteEMagia,
      minimo: { w: 3, h: 3 },
      recolhivel: true,
    },
    {
      id: 'combate',
      titulo: 'Combate',
      dica: DICAS.combate,
      icone: Swords,
      Componente: Combate,
      minimo: { w: 4, h: 3 },
      recolhivel: true,
    },
    {
      id: 'armas',
      titulo: 'Armas e armadura',
      dica: DICAS.armas,
      icone: Crosshair,
      Componente: Armas,
      minimo: { w: 4, h: 8 },
      recolhivel: true,
    },
    {
      id: 'magias',
      titulo: 'Magias',
      dica: DICAS.magias,
      icone: BookOpen,
      Componente: Magias,
      minimo: { w: 4, h: 5 },
      recolhivel: true,
    },
    {
      id: 'pericias',
      titulo: 'Perícias',
      dica: DICAS.pericias,
      icone: ListChecks,
      Componente: Pericias,
      minimo: { w: 4, h: 10 },
      recolhivel: true,
    },
    {
      id: 'outras',
      titulo: 'Especializações e outras perícias',
      dica: DICAS.outrasPericias,
      icone: Wrench,
      Componente: OutrasPericias,
      minimo: { w: 4, h: 4 },
      recolhivel: true,
    },
    {
      id: 'financas',
      titulo: 'Finanças',
      dica: DICAS.financas,
      icone: Coins,
      Componente: Financas,
      minimo: { w: 3, h: 5 },
      recolhivel: true,
    },
    {
      id: 'pertences',
      titulo: 'Equipamento e pertences',
      dica: DICAS.pertences,
      icone: Briefcase,
      Componente: Pertences,
      minimo: { w: 3, h: 4 },
      recolhivel: true,
    },
    {
      id: 'antecedentes',
      titulo: 'Antecedentes e anotações',
      dica: DICAS.antecedentes,
      icone: ScrollText,
      Componente: AntecedentesEAnotacoes,
      minimo: { w: 4, h: 6 },
      recolhivel: true,
    },
  ],
  layoutPadrao: [
    { i: 'caracteristicas', x: 0, y: 0, w: 8, h: 5 },
    { i: 'sorte', x: 8, y: 0, w: 4, h: 5 },
    { i: 'pv', x: 0, y: 5, w: 4, h: 12 },
    { i: 'sanidade', x: 4, y: 5, w: 4, h: 12 },
    { i: 'combate', x: 8, y: 5, w: 4, h: 12 },
    { i: 'armas', x: 0, y: 17, w: 7, h: 16 },
    { i: 'magias', x: 7, y: 17, w: 5, h: 16 },
    { i: 'pericias', x: 0, y: 33, w: 6, h: 24 },
    { i: 'outras', x: 6, y: 33, w: 6, h: 9 },
    { i: 'financas', x: 6, y: 42, w: 6, h: 8 },
    { i: 'pertences', x: 6, y: 50, w: 6, h: 7 },
    { i: 'antecedentes', x: 0, y: 57, w: 12, h: 10 },
  ],
  abas: [
    { id: 'investigador', rotulo: 'Investigador', cards: ['caracteristicas', 'sorte'] },
    { id: 'saude', rotulo: 'Saúde', cards: ['pv', 'sanidade'] },
    { id: 'combate', rotulo: 'Combate', cards: ['combate', 'armas', 'magias'] },
    { id: 'pericias', rotulo: 'Perícias', cards: ['pericias', 'outras'] },
    { id: 'pertences', rotulo: 'Pertences', cards: ['financas', 'pertences'] },
    { id: 'historia', rotulo: 'História', cards: ['antecedentes'] },
  ],
  TopoDoCelular,
  // "Antiquário · 42 anos".
  resumo: (d) =>
    [d.identity.occupation.trim(), d.identity.age ? `${d.identity.age} anos` : '']
      .filter(Boolean)
      .join(' · ') || 'Investigador',
  CamposDoPersonagem,
  AssistenteDeCriacao,
  testes: (dados) => testes(dados),
  rolagem: 'd100',
  depoisDeRolar,
  sorte: {
    atual: (d) => d.luck.current,
    gastar: (d, pontos) => ({ luck: { current: Math.max(0, d.luck.current - pontos) } }),
    mesaDeixa: (opcoes) => temRegra(opcoes, REGRA.gastarSorte),
  },
  calculos: regras,
  dicas: DICAS,
}
