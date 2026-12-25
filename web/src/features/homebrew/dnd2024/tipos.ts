import { NOME_DA_CATEGORIA_DE_TALENTO } from '@/features/fichas/sistemas/dnd2024/catalogo/filtros'
import {
  esquemaDaArma,
  esquemaDaClasse,
  esquemaDaEspecie,
  esquemaDaMagia,
  esquemaDaSubclasse,
  esquemaDoAntecedente,
  esquemaDoItem,
  esquemaDoTalento,
  NOME_DA_ARMA,
  NOME_DA_ARMADURA,
  NOME_DA_CONJURACAO,
  partesDaCriacao,
  resumoDaMagia,
  resumoDoItem,
  resumoDoTalento,
} from '@/features/fichas/sistemas/dnd2024/homebrew'
import {
  NOME_DA_PERICIA,
  NOME_DO_ATRIBUTO,
  NOME_DO_TAMANHO,
  NOME_DO_TIPO_DE_DANO,
} from '@/features/fichas/sistemas/dnd2024/textos'
import { comSinal, paraTexto } from '../numeros'
import { soTextos, type TipoDoSistema } from '../tipos'
import {
  FORMULARIO_DA_ARMA,
  FORMULARIO_DA_CLASSE,
  FORMULARIO_DA_ESPECIE,
  FORMULARIO_DA_MAGIA,
  FORMULARIO_DA_SUBCLASSE,
  FORMULARIO_DO_ANTECEDENTE,
  FORMULARIO_DO_ITEM,
  FORMULARIO_DO_TALENTO,
} from './formularios'
import { ItemDoCatalogo } from './ItemDoCatalogo'

const sigla = (a: keyof typeof NOME_DO_ATRIBUTO) => NOME_DO_ATRIBUTO[a].sigla

/** Os poderes da classe e da subclasse, que o cartão mostra quando abre. */
const poderes = (features: { name: string; level: number; text: string }[]) => ({
  titulo: `Poderes (${features.length})`,
  itens: features.map((f) => ({ nome: `Nível ${f.level} · ${f.name}`, texto: f.text })),
})

export const TIPOS_DO_DND: TipoDoSistema[] = [
  {
    tipo: 'weapon',
    textos: {
      plural: 'Armas',
      novo: 'Nova arma',
      editar: 'Editar arma',
      exemplo: 'Ex.: Lâmina do crepúsculo',
      vazio: 'Nenhuma arma criada ainda.',
      comoUsar: 'Para usar, abra sua ficha e procure "Arma da campanha" em Ações e ataques.',
    },
    formulario: FORMULARIO_DA_ARMA,
    partes: partesDaCriacao,
    resumir: (c) => {
      const a = esquemaDaArma.parse(c.data)
      return {
        numeros: soTextos([
          a.kind === 'melee' ? 'Corpo a corpo' : 'À distância',
          `${a.dice} ${(NOME_DO_TIPO_DE_DANO[a.damageType] ?? '').toLowerCase()}`.trim(),
          a.ability === 'finesse' ? 'Acuidade' : sigla(a.ability),
          a.bonus !== 0 && `${comSinal(a.bonus)} mágico`,
          a.range && `Alcance ${a.range}`,
          a.weight > 0 && `${paraTexto(a.weight)} kg`,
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
      exemplo: 'Ex.: Névoa sussurrante',
      vazio: 'Nenhuma magia criada ainda.',
      comoUsar: 'Para usar, abra sua ficha e procure "Magia da campanha" em Magias.',
    },
    formulario: FORMULARIO_DA_MAGIA,
    partes: partesDaCriacao,
    resumir: (c) => {
      const m = esquemaDaMagia.parse(c.data)
      return {
        numeros: soTextos([
          ...resumoDaMagia(m).split(' · '),
          m.components.join(', '),
          m.duration,
          m.concentration && 'Concentração',
          m.ritual && 'Ritual',
        ]),
        texto: m.description,
      }
    },
  },
  {
    tipo: 'item',
    textos: {
      plural: 'Itens',
      novo: 'Novo item',
      editar: 'Editar item',
      exemplo: 'Ex.: Chave da cripta',
      vazio: 'Nenhum item criado ainda.',
      comoUsar: 'Para usar, abra sua ficha: Inventário, "Adicionar item", aba "Do mestre".',
    },
    formulario: FORMULARIO_DO_ITEM,
    partes: partesDaCriacao,
    resumir: (c) => {
      const i = esquemaDoItem.parse(c.data)
      return { numeros: resumoDoItem(i), texto: i.notes }
    },
    DoCatalogo: ItemDoCatalogo,
  },
  {
    tipo: 'feat',
    textos: {
      plural: 'Talentos',
      novo: 'Novo talento',
      editar: 'Editar talento',
      exemplo: 'Ex.: Faro para tesouros',
      vazio: 'Nenhum talento criado ainda.',
      comoUsar:
        'Para usar, escolha ao subir de nível ou procure "Talento da campanha" em Características.',
    },
    formulario: FORMULARIO_DO_TALENTO,
    partes: partesDaCriacao,
    resumir: (c) => {
      const t = esquemaDoTalento.parse(c.data)
      return {
        numeros: [
          NOME_DA_CATEGORIA_DE_TALENTO[t.category],
          ...soTextos(resumoDoTalento(t).split(' · ')),
        ],
        texto: t.description,
      }
    },
  },
  {
    tipo: 'species',
    textos: {
      plural: 'Espécies',
      novo: 'Nova espécie',
      editar: 'Editar espécie',
      exemplo: 'Ex.: Povo da névoa',
      vazio: 'Nenhuma espécie criada ainda.',
      comoUsar: 'Para usar, escolha a aba "Criadas pelo mestre" na espécie ao criar um personagem.',
    },
    formulario: FORMULARIO_DA_ESPECIE,
    soNaCriacao: true,
    resumir: (c) => {
      const e = esquemaDaEspecie.parse(c.data)
      return {
        numeros: soTextos([
          e.sizes.map((t) => NOME_DO_TAMANHO[t]).join(' ou '),
          `${paraTexto(e.speed)} m`,
          e.darkvision > 0 && `Visão no escuro ${paraTexto(e.darkvision)} m`,
          ...e.resistances.map((r) => `Resiste a ${(NOME_DO_TIPO_DE_DANO[r] ?? r).toLowerCase()}`),
          e.extraHp && '+1 PV por nível',
        ]),
        texto: e.description,
        detalhes: {
          titulo: `Traços (${e.traits.length})`,
          itens: e.traits.map((t) => ({ nome: t.name, texto: t.text })),
        },
      }
    },
  },
  {
    tipo: 'background',
    textos: {
      plural: 'Antecedentes',
      novo: 'Novo antecedente',
      editar: 'Editar antecedente',
      exemplo: 'Ex.: Faroleiro',
      vazio: 'Nenhum antecedente criado ainda.',
      comoUsar:
        'Para usar, escolha a aba "Criados pelo mestre" no antecedente ao criar um personagem.',
    },
    formulario: FORMULARIO_DO_ANTECEDENTE,
    soNaCriacao: true,
    resumir: (c) => {
      const a = esquemaDoAntecedente.parse(c.data)
      return {
        numeros: [
          a.abilities.map(sigla).join(', '),
          ...a.skills.map((s) => NOME_DA_PERICIA[s]),
          `${a.gold} PO`,
        ],
        texto: soTextos([
          a.description,
          a.items.length > 0 &&
            `Equipamento: ${a.items.map((i) => (i.qty > 1 ? `${i.qty}× ${i.name}` : i.name)).join(', ')}.`,
        ]).join('\n'),
      }
    },
  },
  {
    tipo: 'class',
    textos: {
      plural: 'Classes',
      novo: 'Nova classe',
      editar: 'Editar classe',
      exemplo: 'Ex.: Domador de tempestades',
      vazio: 'Nenhuma classe criada ainda.',
      comoUsar:
        'Para usar, escolha a aba "Criadas pelo mestre" na classe ao criar um personagem, ou comece outra classe ao subir de nível.',
    },
    formulario: FORMULARIO_DA_CLASSE,
    soNaCriacao: true,
    resumir: (c) => {
      const k = esquemaDaClasse.parse(c.data)
      return {
        numeros: soTextos([
          `Dado de vida ${k.hitDie}`,
          k.primary.map((a) => NOME_DO_ATRIBUTO[a].nome).join(' ou '),
          `Salvaguardas ${k.saves.map(sigla).join(' e ')}`,
          k.armor.length > 0 && k.armor.map((a) => NOME_DA_ARMADURA[a]).join(', '),
          k.weapons.length > 0 && k.weapons.map((a) => NOME_DA_ARMA[a]).join(', '),
          k.casting !== 'none' && `${NOME_DA_CONJURACAO[k.casting]} (${sigla(k.castingAbility)})`,
        ]),
        texto: k.description,
        mais: [
          {
            nome: 'Perícias',
            texto: `${k.skillCount} à escolha ${
              k.skills.length
                ? `entre ${k.skills.map((s) => NOME_DA_PERICIA[s]).join(', ')}`
                : 'entre todas'
            }.`,
          },
          { nome: 'Moedas para começar', texto: `${k.gold} PO` },
        ],
        detalhes: poderes(k.features),
      }
    },
  },
  {
    tipo: 'subclass',
    textos: {
      plural: 'Subclasses',
      novo: 'Nova subclasse',
      editar: 'Editar subclasse',
      exemplo: 'Ex.: Círculo das marés',
      vazio: 'Nenhuma subclasse criada ainda.',
      comoUsar:
        'Para usar, suba o personagem para o nível 3 da classe: ela aparece junto das subclasses do livro.',
    },
    formulario: FORMULARIO_DA_SUBCLASSE,
    soNaCriacao: true,
    resumir: (c) => {
      const k = esquemaDaSubclasse.parse(c.data)
      return {
        numeros: [`Subclasse de ${k.className}`],
        texto: k.description,
        detalhes: poderes(k.features),
      }
    },
  },
]
