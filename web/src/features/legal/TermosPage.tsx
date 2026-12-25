import { Link } from 'react-router'
import { Pagina } from '@/components/comum/Pagina'
import { EmailDeContato, ULTIMA_ATUALIZACAO } from './comum'

/** Termos de Serviço, públicos. */
export function TermosPage() {
  return (
    <Pagina>
      <article className="legal">
        <h1>Termos de Serviço</h1>
        <p className="legal-data">Última atualização: {ULTIMA_ATUALIZACAO}</p>

        <p>
          O RPGuild é um site para organizar mesas de RPG: campanhas, fichas, documentos, agenda e
          rolagens. Ao criar uma conta ou usar o site, você concorda com estes termos. Leia também a
          nossa <Link to="/privacidade">Política de Privacidade</Link>.
        </p>

        <h2>Uso pessoal</h2>
        <p>
          O RPGuild é para uso pessoal e não comercial: jogar e organizar as suas mesas com os seus
          amigos. Não use o site para vender serviços, fazer propaganda ou coletar dados de outras
          pessoas.
        </p>

        <h2>O que você envia</h2>
        <p>
          Você é responsável pelo conteúdo que envia: textos, fichas, documentos e imagens. Não
          envie conteúdo ilegal, ofensivo ou que viole direitos de outras pessoas, nem material de
          terceiros (imagens, textos, mapas) sem permissão de quem tem os direitos.
        </p>

        <h2>Oficina e denúncias</h2>
        <p>
          Ao publicar uma criação na oficina, você confirma que ela é sua ou que tem permissão de
          quem fez. Qualquer pessoa com conta pode denunciar uma criação de outra. A administração
          analisa e pode ignorar a denúncia, avisar o autor ou tirar a criação do ar. O autor recebe
          o motivo por e-mail e pode contestar uma vez.
        </p>

        <h2>Vídeos do YouTube</h2>
        <p>
          As músicas do YouTube tocam pelo player do próprio YouTube. Ao usá-las, você também
          concorda com os{' '}
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">
            Termos de Serviço do YouTube
          </a>
          .
        </p>

        <h2>Campanhas</h2>
        <p>
          O mestre é o responsável pela campanha que cria: quem é convidado, o que fica público para
          os jogadores e a exclusão da campanha. Os jogadores continuam responsáveis pelo que eles
          mesmos enviam.
        </p>

        <h2>Suspensão de contas</h2>
        <p>
          Podemos suspender ou banir contas que violem estes termos, como em casos de conteúdo
          ilegal, abuso de outros usuários ou uso que prejudique o funcionamento do site. A pessoa
          recebe o motivo por e-mail. Se ela for mestre, os jogadores são avisados, sem o motivo.
        </p>
        <p>
          Quando um mestre é banido, as campanhas dele são canceladas. Os jogadores têm 30 dias para
          baixar as fichas e os documentos que viam e guardar as criações da campanha na oficina,
          com o nome de quem criou. Depois disso, tudo é apagado.
        </p>

        <h2>O serviço</h2>
        <p>
          O RPGuild é oferecido &quot;como está&quot;, sem garantia de disponibilidade: o site pode
          ficar fora do ar, mudar ou perder funcionalidades. Faça cópias do que for importante para
          você.
        </p>

        <h2>Mudanças nos termos</h2>
        <p>
          Podemos mudar estes termos. Quando isso acontecer, avisamos no site e atualizamos a data
          no topo desta página. Continuar usando o RPGuild depois do aviso significa concordar com a
          nova versão.
        </p>

        <h2>Contato</h2>
        <p>
          Dúvidas, denúncias ou pedidos: <EmailDeContato />.
        </p>
      </article>
    </Pagina>
  )
}
