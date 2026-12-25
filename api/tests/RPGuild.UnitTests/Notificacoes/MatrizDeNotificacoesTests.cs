using RPGuild.Application.Notificacoes;

namespace RPGuild.UnitTests.Notificacoes;

public class MatrizDeNotificacoesTests
{
    [Theory]
    [InlineData(TiposDeNotificacao.BoasVindas, true, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.RedefinicaoDeSenha, false, EnvioPorEmail.Direto)]
    [InlineData(TiposDeNotificacao.SenhaAlterada, false, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.EmailAlterado, false, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.ConfirmacaoDeEmail, false, EnvioPorEmail.Direto)]
    [InlineData(TiposDeNotificacao.AmizadeRecebida, true, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.AmizadeAceita, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.AmizadeRecusada, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.CampanhaEditada, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.CampanhaExcluida, true, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.ConviteRecebido, true, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.ConviteAceito, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.ConviteRecusado, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.ConviteCancelado, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.JogadorEntrou, true, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.ChamadaAberta, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.ContaBloqueada, false, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.MestreSuspenso, true, EnvioPorEmail.Nenhum)]
    [InlineData(TiposDeNotificacao.CampanhaCancelada, true, EnvioPorEmail.Fila)]
    [InlineData(TiposDeNotificacao.AvisoGeral, true, EnvioPorEmail.Nenhum)]
    public void CanaisDe_TipoConhecido_TemOsCanaisDaMatriz(string tipo, bool sininho, EnvioPorEmail email)
    {
        // Act
        var canais = MatrizDeNotificacoes.CanaisDe(tipo);

        // Assert
        canais.ShouldBe(new CanaisDaNotificacao(sininho, email));
    }

    [Fact]
    public void Tipos_ValoresGravados_SaoOsTextosDaMatriz()
    {
        // Assert: é o texto que vai para notifications.tipo e que o front lê.
        TiposDeNotificacao.BoasVindas.ShouldBe("welcome");
        TiposDeNotificacao.RedefinicaoDeSenha.ShouldBe("password_reset");
        TiposDeNotificacao.SenhaAlterada.ShouldBe("password_changed");
        TiposDeNotificacao.EmailAlterado.ShouldBe("email_changed");
        TiposDeNotificacao.ConfirmacaoDeEmail.ShouldBe("email_confirmation");
        TiposDeNotificacao.AmizadeRecebida.ShouldBe("friend_request_received");
        TiposDeNotificacao.AmizadeAceita.ShouldBe("friend_request_accepted");
        TiposDeNotificacao.AmizadeRecusada.ShouldBe("friend_request_declined");
        TiposDeNotificacao.CampanhaEditada.ShouldBe("campaign_updated");
        TiposDeNotificacao.CampanhaExcluida.ShouldBe("campaign_deleted");
        TiposDeNotificacao.ConviteRecebido.ShouldBe("invite_received");
        TiposDeNotificacao.ConviteAceito.ShouldBe("invite_accepted");
        TiposDeNotificacao.ConviteRecusado.ShouldBe("invite_declined");
        TiposDeNotificacao.ConviteCancelado.ShouldBe("invite_canceled");
        TiposDeNotificacao.JogadorEntrou.ShouldBe("player_joined");
    }

    [Theory]
    [InlineData("tipo_que_nao_existe")]
    [InlineData("")]
    [InlineData("BOAS_VINDAS")]
    public void CanaisDe_TipoDesconhecido_LancaArgumentException(string tipo)
    {
        // Act & Assert
        Should.Throw<ArgumentException>(() => MatrizDeNotificacoes.CanaisDe(tipo));
    }
}
