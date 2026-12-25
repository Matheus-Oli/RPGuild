import { linkDaCancelada } from '@/lib/api/campanhasCanceladas'
import { dataDaSessao, diaDoMes, diaEHora } from '@/lib/datas'
import type { Notificacao } from '@/lib/tempo-real/sininho'

/** Categoria do aviso: escolhe o ícone e as cores (as do protótipo). */
export type Categoria =
  'convite' | 'sessao' | 'conflito' | 'amigo' | 'doc' | 'mensagem' | 'chamada' | 'outra'

/** Um pedaço do texto; os nomes (pessoas, campanhas, sessões, documentos) vão em negrito. */
export type Parte = readonly [texto: string, negrito: boolean]

export interface NotificacaoMontada {
  categoria: Categoria
  partes: Parte[]
  /** O botão do aviso e para onde ele leva; sem botão, clicar só marca como lida. */
  acao: { rotulo: string; para: string } | null
}

type Dados = Record<string, unknown>

/** Um campo de texto do `data` ('' se faltar). */
const texto = (d: Dados, chave: string): string => {
  const valor = d[chave]
  return typeof valor === 'string' ? valor : ''
}

const id = (d: Dados, chave: string) => encodeURIComponent(texto(d, chave))

/** Nome da pessoa ou, sem nome, o @nick. */
const pessoa = (d: Dados, nome: string, nick: string) =>
  texto(d, nome) || (texto(d, nick) ? `@${texto(d, nick)}` : 'Alguém')

const n = (s: string): Parte => [s, true]
const t = (s: string): Parte => [s, false]

const verTaberna = { rotulo: 'Ver Taberna', para: '/taberna' }
const abrirCampanha = (d: Dados) => ({
  rotulo: 'Abrir campanha',
  para: `/campanhas/${id(d, 'campaignId')}`,
})
const abrirAgenda = (d: Dados) => ({
  rotulo: 'Abrir agenda',
  para: `/agenda?sessao=${id(d, 'sessionId')}`,
})
const lerDocumento = (d: Dados) => ({
  rotulo: 'Ler',
  para: `/campanhas/${id(d, 'campaignId')}/documentos/${id(d, 'documentId')}`,
})

const verDecisao = (d: Dados) => ({
  rotulo: 'Ver decisão',
  para: `/moderacao/${id(d, 'decisionId')}`,
})

/** " Motivo: “...”." quando há motivo; senão, nada. */
const motivo = (d: Dados): Parte[] =>
  texto(d, 'reason') ? [t(` Motivo: “${texto(d, 'reason')}”.`)] : []

type Montador = (d: Dados) => NotificacaoMontada

/**
 * O texto de cada tipo, montado a partir do `data` (os nomes vêm gravados de quando o aviso foi
 * criado). Para um tipo novo, acrescente uma entrada aqui.
 */
const TIPOS: Record<string, Montador> = {
  welcome: () => ({
    categoria: 'amigo',
    partes: [t('Boas-vindas ao '), n('RPGuild'), t('! Que tal completar o seu perfil?')],
    acao: { rotulo: 'Ver perfil', para: '/perfil' },
  }),

  friend_request_received: (d) => ({
    categoria: 'amigo',
    partes: [n(pessoa(d, 'fromName', 'fromNick')), t(' te enviou um pedido de amizade.')],
    acao: verTaberna,
  }),
  friend_request_accepted: (d) => ({
    categoria: 'amigo',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(d.viaLink === true ? ' aceitou seu link de amizade.' : ' aceitou seu pedido de amizade.'),
    ],
    acao: verTaberna,
  }),
  friend_request_declined: (d) => ({
    categoria: 'amigo',
    partes: [n(pessoa(d, 'name', 'nick')), t(' recusou seu pedido de amizade.')],
    acao: verTaberna,
  }),

  invite_received: (d) => ({
    categoria: 'convite',
    partes: [
      n(pessoa(d, 'gmName', 'gmNick')),
      t(' te convidou para a campanha '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: { rotulo: 'Ver convite', para: `/convites/${id(d, 'inviteId')}` },
  }),
  invite_accepted: (d) => ({
    categoria: 'convite',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' aceitou o convite para '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: abrirCampanha(d),
  }),
  invite_declined: (d) => ({
    categoria: 'convite',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' recusou o convite para '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: abrirCampanha(d),
  }),
  invite_canceled: (d) => ({
    categoria: 'convite',
    partes: [t('O convite para '), n(texto(d, 'campaignName')), t(' foi cancelado.')],
    acao: null,
  }),
  player_joined: (d) => ({
    categoria: 'amigo',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' entrou na campanha '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: abrirCampanha(d),
  }),
  campaign_updated: (d) => ({
    categoria: 'convite',
    partes: [t('O mestre atualizou a campanha '), n(texto(d, 'campaignName')), t('.')],
    acao: abrirCampanha(d),
  }),

  leave_requested: (d) => ({
    categoria: 'convite',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' pediu para sair da campanha '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: abrirCampanha(d),
  }),
  leave_request_answered: (d) =>
    texto(d, 'result') === 'approved'
      ? {
          categoria: 'convite',
          partes: [t('Seu pedido para sair de '), n(texto(d, 'campaignName')), t(' foi aprovado.')],
          acao: null,
        }
      : {
          categoria: 'convite',
          partes: [
            t('Seu pedido para sair de '),
            n(texto(d, 'campaignName')),
            t(' foi recusado.'),
            ...motivo(d),
          ],
          acao: abrirCampanha(d),
        },
  removed_from_campaign: (d) => ({
    categoria: 'convite',
    partes: [
      n(texto(d, 'gmName') || 'O mestre'),
      t(' removeu você da campanha '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: null,
  }),
  campaign_deleted: (d) => ({
    categoria: 'convite',
    partes: [
      n(texto(d, 'gmName') || 'O mestre'),
      t(' excluiu a campanha '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: null,
  }),

  session_invite: (d) => ({
    categoria: 'sessao',
    partes: [
      n(pessoa(d, 'gmName', 'gmNick')),
      t(' te chamou para '),
      n(texto(d, 'title')),
      t(', em '),
      n(texto(d, 'campaignName')),
      t(`, ${dataDaSessao(texto(d, 'start'))}.`),
    ],
    acao: abrirAgenda(d),
  }),
  session_updated: (d) => ({
    categoria: 'sessao',
    partes: [n(texto(d, 'title')), t(` mudou para ${dataDaSessao(texto(d, 'start'))}.`)],
    acao: abrirAgenda(d),
  }),
  session_canceled: (d) => ({
    categoria: 'sessao',
    partes: [
      n(texto(d, 'title')),
      t(`, marcada para ${dataDaSessao(texto(d, 'start'))}, foi cancelada.`),
    ],
    acao: abrirAgenda(d),
  }),
  session_uninvited: (d) => ({
    categoria: 'sessao',
    partes: [
      t('Você não está mais na lista de convidados de '),
      n(texto(d, 'title')),
      t(', em '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: abrirCampanha(d),
  }),
  session_response: (d) => {
    const quem = n(pessoa(d, 'name', 'nick'))
    const sessao = n(texto(d, 'title'))
    const porStatus: Record<string, Parte[]> = {
      going: [quem, t(' vai a '), sessao, t('.')],
      maybe: [quem, t(' talvez vá a '), sessao, t('.')],
      not_going: [quem, t(' não vai a '), sessao, t('.'), ...motivo(d)],
    }
    const resposta = porStatus[texto(d, 'status')] ?? [
      quem,
      t(' respondeu ao convite de '),
      sessao,
      t('.'),
    ]
    return { categoria: 'sessao', partes: resposta, acao: abrirAgenda(d) }
  },
  session_conflict: (d) => ({
    categoria: 'conflito',
    partes: [
      t('Conflito de horário: '),
      n(texto(d, 'title')),
      t(' e '),
      n(texto(d, 'conflictWithTitle')),
      t(` no mesmo horário, ${dataDaSessao(texto(d, 'start'))}.`),
    ],
    acao: { rotulo: 'Resolver', para: `/agenda?sessao=${id(d, 'sessionId')}` },
  }),

  conversation_message: (d) => ({
    categoria: 'mensagem',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' mandou mensagem'),
      ...(texto(d, 'groupName') ? [t(' em '), n(texto(d, 'groupName'))] : []),
      t('.'),
    ],
    acao: { rotulo: 'Abrir conversa', para: `/mensagens/${id(d, 'conversationId')}` },
  }),

  conversation_mention: (d) => ({
    categoria: 'mensagem',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' mencionou você'),
      ...(texto(d, 'groupName') ? [t(' em '), n(texto(d, 'groupName'))] : []),
      t('.'),
    ],
    acao: { rotulo: 'Abrir conversa', para: `/mensagens/${id(d, 'conversationId')}` },
  }),

  call_started: (d) => ({
    categoria: 'chamada',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' abriu a chamada de voz de '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: { rotulo: 'Abrir o chat', para: `/campanhas/${id(d, 'campaignId')}#sec-chat` },
  }),

  workshop_item_updated: (d) => ({
    categoria: 'doc',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' mudou '),
      n(texto(d, 'title')),
      t(', que você salvou. A sua cópia continua como estava.'),
    ],
    acao: { rotulo: 'Ver e atualizar', para: '/oficina?aba=salvas' },
  }),

  workshop_item_reported: (d) => ({
    categoria: 'doc',
    partes: [t('Denunciaram '), n(texto(d, 'title')), t(' na oficina.')],
    acao: { rotulo: 'Ver denúncias', para: '/administracao?aba=denuncias' },
  }),
  workshop_item_moderated: (d) => ({
    categoria: 'doc',
    partes:
      texto(d, 'action') === 'remove'
        ? [t('A sua criação '), n(texto(d, 'title')), t(' saiu do ar.')]
        : [t('A administração mandou um aviso sobre '), n(texto(d, 'title')), t('.')],
    acao: verDecisao(d),
  }),
  moderation_appeal_received: (d) => ({
    categoria: 'doc',
    partes: [t('O autor de '), n(texto(d, 'title')), t(' contestou a sua decisão.')],
    acao: { rotulo: 'Ver contestação', para: '/administracao?ver=contestacoes' },
  }),
  moderation_appeal_answered: (d) => ({
    categoria: 'doc',
    partes: [
      t('A sua contestação sobre '),
      n(texto(d, 'title')),
      t(d.accepted === true ? ' foi aceita.' : ' foi recusada.'),
    ],
    acao: verDecisao(d),
  }),

  campaign_gm_suspended: (d) => ({
    categoria: 'conflito',
    partes: [
      t('A conta de '),
      n(texto(d, 'gmName')),
      t(', mestre de '),
      n(texto(d, 'campaignName')),
      t(`, foi suspensa até ${diaEHora(texto(d, 'until'))}. A campanha continua como está.`),
    ],
    acao: abrirCampanha(d),
  }),
  campaign_canceled: (d) => ({
    categoria: 'conflito',
    partes: [
      t('A campanha '),
      n(texto(d, 'campaignName')),
      t(' foi cancelada, porque a conta de '),
      n(texto(d, 'gmName')),
      t(` foi banida. Você pode guardar o que era seu até ${diaDoMes(texto(d, 'deadline'))}.`),
    ],
    acao: { rotulo: 'Guardar', para: linkDaCancelada(id(d, 'campaignId')) },
  }),
  campaign_restored: (d) => ({
    categoria: 'convite',
    partes: [t('A campanha '), n(texto(d, 'campaignName')), t(' voltou.')],
    acao: abrirCampanha(d),
  }),
  announcement: (d) => ({
    categoria: 'outra',
    partes: [t('Aviso do RPGuild: '), n(texto(d, 'title'))],
    acao: { rotulo: 'Ler', para: `/avisos/${id(d, 'announcementId')}` },
  }),

  document_published: (d) => ({
    categoria: 'doc',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' publicou '),
      n(texto(d, 'title')),
      t(' em '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: lerDocumento(d),
  }),
  document_shared: (d) => ({
    categoria: 'doc',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' compartilhou '),
      n(texto(d, 'title')),
      t(' com você em '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: lerDocumento(d),
  }),
  document_updated: (d) => ({
    categoria: 'doc',
    partes: [
      n(pessoa(d, 'name', 'nick')),
      t(' editou '),
      n(texto(d, 'title')),
      t(' em '),
      n(texto(d, 'campaignName')),
      t('.'),
    ],
    acao: lerDocumento(d),
  }),
}

/** Tipo que o front ainda não conhece (algum novo na API): texto genérico, sem botão. */
const DESCONHECIDA: NotificacaoMontada = {
  categoria: 'outra',
  partes: [t('Nova notificação')],
  acao: null,
}

/** O texto, a categoria e o botão de uma notificação; nunca quebra, nem com `data` incompleto. */
export function montarNotificacao(notificacao: Notificacao): NotificacaoMontada {
  const montar = Object.prototype.hasOwnProperty.call(TIPOS, notificacao.type)
    ? TIPOS[notificacao.type]
    : undefined
  if (!montar) return DESCONHECIDA
  try {
    return montar(notificacao.data ?? {})
  } catch {
    return DESCONHECIDA
  }
}
