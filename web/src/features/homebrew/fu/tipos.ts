import {
  esquemaDaHeroica,
  esquemaDoFeiticoDoMestre,
  itemDaCriacao,
  partesDaCriacao,
} from '@/features/fichas/sistemas/fu/homebrew'
import { esquemaDaClassePropria } from '@/features/fichas/sistemas/fu/classes/proprias'
import { textoDosBeneficios } from '@/features/fichas/sistemas/fu/niveis'
import { resumoDoItem } from '@/features/fichas/sistemas/fu/resumoDoItem'
import { nomeDoCodigo } from '@/features/fichas/sistemas/fu/textos'
import type { Criacao } from '@/lib/api/homebrew'
import { soTextos, type Resumo, type TipoDoSistema } from '../tipos'
import {
  FORMULARIO_DA_ARMA,
  FORMULARIO_DA_ARMADURA,
  FORMULARIO_DA_CLASSE,
  FORMULARIO_DA_HEROICA,
  FORMULARIO_DO_ACESSORIO,
  FORMULARIO_DO_ESCUDO,
  FORMULARIO_DO_FEITICO,
} from './formularios'

const comMaiuscula = (t: string) => t && t[0].toUpperCase() + t.slice(1)

function resumirEquipamento(c: Criacao): Resumo {
  const item = itemDaCriacao(c)
  return {
    numeros: [
      ...soTextos(resumoDoItem(item).split(' · ')).map(comMaiuscula),
      `${item.cost.toLocaleString('pt-BR')} zênites`,
    ],
    texto: item.notes,
  }
}

const NO_EQUIPAMENTO =
  'Para usar, abra sua ficha e procure "Da campanha" em Equipamento, para comprar ou adicionar sem custo.'

export const TIPOS_DO_FU: TipoDoSistema[] = [
  {
    tipo: 'weapon',
    textos: {
      plural: 'Armas',
      novo: 'Nova arma',
      editar: 'Editar arma',
      exemplo: 'Ex.: Lâmina do crepúsculo',
      vazio: 'Nenhuma arma criada ainda.',
      comoUsar: NO_EQUIPAMENTO,
    },
    formulario: FORMULARIO_DA_ARMA,
    partes: partesDaCriacao,
    resumir: resumirEquipamento,
  },
  {
    tipo: 'armor',
    textos: {
      plural: 'Armaduras',
      novo: 'Nova armadura',
      editar: 'Editar armadura',
      exemplo: 'Ex.: Couraça de escamas',
      vazio: 'Nenhuma armadura criada ainda.',
      comoUsar: NO_EQUIPAMENTO,
    },
    formulario: FORMULARIO_DA_ARMADURA,
    partes: partesDaCriacao,
    resumir: resumirEquipamento,
  },
  {
    tipo: 'shield',
    textos: {
      plural: 'Escudos',
      novo: 'Novo escudo',
      editar: 'Editar escudo',
      exemplo: 'Ex.: Escudo espelhado',
      vazio: 'Nenhum escudo criado ainda.',
      comoUsar: NO_EQUIPAMENTO,
    },
    formulario: FORMULARIO_DO_ESCUDO,
    partes: partesDaCriacao,
    resumir: resumirEquipamento,
  },
  {
    tipo: 'accessory',
    textos: {
      plural: 'Acessórios',
      novo: 'Novo acessório',
      editar: 'Editar acessório',
      exemplo: 'Ex.: Anel do vigia',
      vazio: 'Nenhum acessório criado ainda.',
      comoUsar: NO_EQUIPAMENTO,
    },
    formulario: FORMULARIO_DO_ACESSORIO,
    partes: partesDaCriacao,
    resumir: resumirEquipamento,
  },
  {
    tipo: 'spell',
    textos: {
      plural: 'Feitiços',
      novo: 'Novo feitiço',
      editar: 'Editar feitiço',
      exemplo: 'Ex.: Névoa sussurrante',
      vazio: 'Nenhum feitiço criado ainda.',
      comoUsar: 'Para usar, abra sua ficha e procure "Da campanha" em Aprender feitiço.',
    },
    formulario: FORMULARIO_DO_FEITICO,
    partes: partesDaCriacao,
    resumir: (c) => {
      const s = esquemaDoFeiticoDoMestre.parse(c.data)
      return {
        numeros: soTextos([
          `${s.mp} PM`,
          s.target,
          s.duration,
          s.offensive && 'Ofensivo',
          s.damageType && `RA + ${s.damage ?? 0} ${nomeDoCodigo(s.damageType)}`,
        ]),
        texto: s.notes,
      }
    },
  },
  {
    tipo: 'heroic',
    textos: {
      plural: 'Poderes heroicos',
      novo: 'Novo poder heroico',
      editar: 'Editar poder heroico',
      exemplo: 'Ex.: Último juramento',
      vazio: 'Nenhum poder heroico criado ainda.',
      comoUsar: 'Para usar, domine uma classe e procure "Da campanha" ao escolher o poder heroico.',
    },
    formulario: FORMULARIO_DA_HEROICA,
    partes: partesDaCriacao,
    resumir: (c) => ({ numeros: [], texto: esquemaDaHeroica.parse(c.data).notes }),
  },
  {
    tipo: 'class',
    textos: {
      plural: 'Classes',
      novo: 'Nova classe',
      editar: 'Editar classe',
      exemplo: 'Ex.: Cartógrafo',
      vazio: 'Nenhuma classe criada ainda.',
      comoUsar:
        'Para usar, escolha a aba "Criadas pelo mestre" nas classes ao criar um personagem, ou "Da campanha" ao subir de nível.',
    },
    formulario: FORMULARIO_DA_CLASSE,
    soNaCriacao: true,
    resumir: (c) => {
      const k = esquemaDaClassePropria.parse(c.data)
      return {
        numeros: soTextos(textoDosBeneficios(k).split(' · ')).map(comMaiuscula),
        texto: k.summary,
        detalhes: {
          titulo: `Poderes (${k.skills.length})`,
          itens: k.skills.map((s) => ({
            nome: s.max > 1 ? `${s.name} (até NP ${s.max})` : s.name,
            texto: s.text,
          })),
        },
      }
    },
  },
]
