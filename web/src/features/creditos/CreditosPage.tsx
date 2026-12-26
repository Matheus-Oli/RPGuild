import { Pagina } from '@/components/comum/Pagina'

const SRD_521 = 'https://www.dndbeyond.com/srd'
const SRD_51 = 'https://dnd.wizards.com/resources/systems-reference-document'
const CC_BY = 'https://creativecommons.org/licenses/by/4.0/legalcode'
const POLITICA_DA_CHAOSIUM = 'https://www.chaosium.com/fan-material-policy/'
const LICENCA_DO_FU =
  'https://need.games/wp-content/uploads/2024/06/Fabula-Ultima-Third-Party-Tabletop-License-1.0.pdf'

const Externo = ({ href }: { href: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className="creditos-link">
    {href}
  </a>
)

/**
 * Créditos do conteúdo de regras. D&D (seção 11 da especificação do Conteúdo D&D): as duas
 * atribuições em inglês, exatamente como a licença CC-BY 4.0 pede, e o parágrafo em português.
 * Call of Cthulhu: o aviso que a Política de Material de Fã da Chaosium exige, no texto dela (versão
 * de 13/10/2023), com o link da política. É o único lugar do site com esse aviso.
 * Interface: de onde vieram os componentes (a versão grátis do Skiper UI pede o crédito).
 * Fabula Ultima: o aviso da seção 6 da Third-Party Tabletop License 1.0, a linha "requires" e o link
 * da licença. Sem o aviso de conteúdo de IA (decisão do Matheus, 20/12/2026).
 */
export function CreditosPage() {
  return (
    <Pagina>
      <article className="creditos">
        <h1>Créditos</h1>
        <h2>Dungeons &amp; Dragons</h2>
        <section lang="en">
          <p>
            This work includes material from the System Reference Document 5.2.1 (&quot;SRD
            5.2.1&quot;) by Wizards of the Coast LLC, available at <Externo href={SRD_521} />. The
            SRD 5.2.1 is licensed under the Creative Commons Attribution 4.0 International License,
            available at <Externo href={CC_BY} />.
          </p>
          <p>
            This work includes material taken from the System Reference Document 5.1 (&quot;SRD
            5.1&quot;) by Wizards of the Coast LLC and available at <Externo href={SRD_51} />. The
            SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License
            available at <Externo href={CC_BY} />.
          </p>
        </section>
        <p>
          Textos traduzidos e adaptados para o português pelo RPGuild (medidas convertidas para o
          sistema métrico). O RPGuild é compatível com a quinta edição (5E) e não tem relação com a
          Wizards of the Coast. Dados estruturados obtidos de 5e-bits/5e-database (MIT) e
          ttrpg_srd_markdown (MIT). Nomes e busca dos emojis: emojibase (MIT).
        </p>

        <h2>Call of Cthulhu</h2>
        <section lang="en">
          <p>
            This website uses trademarks and/or copyrights owned by Chaosium Inc/Moon Design
            Publications LLC, which are used under Chaosium Inc&rsquo;s Fan Material Policy. We are
            expressly prohibited from charging you to use or access this content. This website is
            not published, endorsed, or specifically approved by Chaosium Inc. For more information
            about Chaosium Inc&rsquo;s products, please visit{' '}
            <Externo href="https://www.chaosium.com" />.
          </p>
        </section>
        <p>
          Call of Cthulhu é marca registrada da Chaosium Inc. A ficha, as rolagens e as listas de
          perícias, ocupações, armas e magias do RPGuild seguem as regras da 7ª edição, com nomes e
          números do livro e descrições escritas por nós, sem copiar o texto. Usado conforme a{' '}
          <a href={POLITICA_DA_CHAOSIUM} target="_blank" rel="noreferrer" className="creditos-link">
            Política de Material de Fã da Chaosium
          </a>
          .
        </p>

        <h2>Fabula Ultima</h2>
        <section lang="en">
          <p>
            RPGuild is an independent production by The RPGuild Team and is not affiliated with Need
            Games or Rooster Games. It is published under the Fabula Ultima Third-Party Tabletop
            License 1.0. Fabula Ultima is a roleplaying game created by Emanuele Galletto and
            published by Need Games. Fabula Ultima is &copy; Need Games and Rooster Games.
          </p>
          <p>RPGuild requires the Fabula Ultima Core Rulebook.</p>
          <p>
            Fabula Ultima Third-Party Tabletop License 1.0: <Externo href={LICENCA_DO_FU} />
          </p>
        </section>
        <p>
          A ficha, as rolagens e as listas do RPGuild seguem as regras do livro básico e dos três
          Atlas, com os termos de jogo em inglês e as dicas escritas por nós, sem copiar o texto dos
          livros. Para jogar, é preciso ter o livro básico.
        </p>

        <h2>Interface</h2>
        <p>
          Alguns componentes e efeitos do site são adaptados de{' '}
          <Externo href="https://reactbits.dev" /> (React Bits),{' '}
          <Externo href="https://magicui.design" /> (Magic UI, MIT) e{' '}
          <Externo href="https://skiper-ui.com" /> (Skiper UI, a troca entre claro e escuro).
        </p>
        <p>
          As fontes dos números dos dados são adaptadas de fontes gratuitas do Google Fonts (SIL
          Open Font License 1.1). Os autores e a licença estão em{' '}
          <a href="/dados/fontes/LICENSE.txt" className="creditos-link">
            /dados/fontes/LICENSE.txt
          </a>
          .
        </p>
        <p>
          Alguns sons dos dados são gravações em domínio público (CC0), entre elas as batidas da{' '}
          <Externo href="https://kenney.nl" /> e os miados de Kerzoven, AntumDeluge e Ben Burnes. A
          lista completa está em{' '}
          <a href="/dados/sounds/LICENSE.txt" className="creditos-link">
            /dados/sounds/LICENSE.txt
          </a>
          .
        </p>
      </article>
    </Pagina>
  )
}
