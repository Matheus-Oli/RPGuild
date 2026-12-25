import { textoDosCustos } from '@/features/fichas/sistemas/coc/combate'
import { nomeDaOpcao, nomeDaPericia } from '@/features/fichas/sistemas/coc/criacao/estado'
import {
  armaDaCriacao,
  feiticoDaCriacao,
  itemDaCriacao,
  lerOcupacao,
  periciaDaCriacao,
} from '@/features/fichas/sistemas/coc/homebrew'
import type { OpcaoDePericia } from '@/features/fichas/sistemas/coc/ocupacoes'
import { NOME_DA_CARACTERISTICA, NOME_DO_GRUPO } from '@/features/fichas/sistemas/coc/textos'
import { soTextos, type TipoDoSistema } from '../tipos'
import {
  FORMULARIO_DA_ARMA,
  FORMULARIO_DA_MAGIA,
  FORMULARIO_DA_OCUPACAO,
  FORMULARIO_DA_PERICIA,
  FORMULARIO_DO_ITEM,
} from './formularios'

export const TIPOS_DO_COC: TipoDoSistema[] = [
  {
    tipo: 'weapon',
    textos: {
      plural: 'Armas',
      novo: 'Nova arma',
      editar: 'Editar arma',
      exemplo: 'Ex.: Adaga cerimonial',
      vazio: 'Nenhuma arma criada ainda.',
      comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Adicionar arma.',
    },
    formulario: FORMULARIO_DA_ARMA,
    resumir: (c) => {
      const a = armaDaCriacao(c)
      const extra = { full: ' + DX', half: ' + ½ DX', none: '' }[a.db]
      return {
        numeros: soTextos([
          nomeDaPericia(a.skill as OpcaoDePericia),
          `Dano ${a.damage}${extra}`,
          a.range && `Alcance ${a.range}`,
          `Usos ${a.attacks}`,
          a.capacity !== null && `Munição ${a.capacity}`,
          a.malfunction !== null && `Defeito ${a.malfunction}`,
          a.impale && 'Empala',
        ]),
        texto: a.notes,
      }
    },
  },
  {
    tipo: 'spell',
    textos: {
      plural: 'Magias',
      novo: 'Nova magia',
      editar: 'Editar magia',
      exemplo: 'Ex.: Chamar a névoa',
      vazio: 'Nenhuma magia criada ainda.',
      comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Adicionar feitiço.',
    },
    formulario: FORMULARIO_DA_MAGIA,
    resumir: (c) => {
      const f = feiticoDaCriacao(c)
      return {
        numeros: soTextos([textoDosCustos(f) || 'Sem custo', f.castingTime]),
        texto: soTextos([f.summary, f.notes]).join('\n'),
      }
    },
  },
  {
    tipo: 'skill',
    textos: {
      plural: 'Perícias',
      novo: 'Nova perícia',
      editar: 'Editar perícia',
      exemplo: 'Ex.: Radioamadorismo',
      vazio: 'Nenhuma perícia criada ainda.',
      comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Adicionar perícia.',
    },
    formulario: FORMULARIO_DA_PERICIA,
    resumir: (c) => {
      const p = periciaDaCriacao(c)
      return {
        numeros: [`Base ${p.base}%`, ...(p.group === 'custom' ? [] : [NOME_DO_GRUPO[p.group]])],
      }
    },
  },
  {
    tipo: 'item',
    textos: {
      plural: 'Itens',
      novo: 'Novo item',
      editar: 'Editar item',
      exemplo: 'Ex.: Lanterna a óleo',
      vazio: 'Nenhum item criado ainda.',
      comoUsar: 'Para usar, abra sua ficha e escolha em Adicionar item da campanha.',
    },
    formulario: FORMULARIO_DO_ITEM,
    resumir: (c) => ({ numeros: [], texto: itemDaCriacao(c).notes }),
  },
  {
    tipo: 'occupation',
    textos: {
      plural: 'Ocupações',
      novo: 'Nova ocupação',
      editar: 'Editar ocupação',
      exemplo: 'Ex.: Faroleiro',
      vazio: 'Nenhuma ocupação criada ainda.',
      comoUsar:
        'Para usar, escolha a aba "Criadas pelo mestre" na ocupação ao criar um personagem.',
    },
    formulario: FORMULARIO_DA_OCUPACAO,
    resumir: (c) => {
      const o = lerOcupacao(c.data)
      const outras = o.points.oneOf.map((x) => NOME_DA_CARACTERISTICA[x].sigla).join(' ou ')
      const vagas = o.slots.filter((v) => v.options.length)
      const livres = o.slots.length - vagas.length
      const pericias = [
        ...vagas.map((v) => v.options.map(nomeDaOpcao).join(' ou ')),
        ...(livres ? [`${livres} à escolha`] : []),
      ]
      return {
        numeros: [
          `Crédito ${o.credit.min}–${o.credit.max}`,
          outras
            ? `EDU × 2 + ${o.points.oneOf.length > 1 ? `(${outras})` : outras} × 2`
            : 'EDU × 4',
        ],
        texto: soTextos([o.summary, `Perícias: ${pericias.join(', ')}.`]).join('\n'),
      }
    },
    soNaCriacao: true,
  },
]
