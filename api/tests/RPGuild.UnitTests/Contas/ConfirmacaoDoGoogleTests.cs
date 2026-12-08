using RPGuild.Application.Contas;

namespace RPGuild.UnitTests.Contas;

public class ConfirmacaoDoGoogleTests
{
    private const string Subject = "109876543210987654321";

    private static readonly DateTimeOffset Agora = new(2026, 12, 8, 18, 0, 0, TimeSpan.Zero);

    private static readonly DadosDoPerfil SemSenha =
        new(Guid.NewGuid(), "Muirenn", "muirenn", "muirenn@gmail.com", null, TemSenha: false, GoogleSubject: Subject);

    [Fact]
    public void Conferir_MesmaContaGoogleEmitidaAgora_Vale() =>
        ConfirmacaoDoGoogle.Conferir(Identidade(Subject, Agora), SemSenha, Agora).ShouldBeNull();

    [Fact]
    public void Conferir_EmitidaNoLimiteDosCincoMinutos_Vale() =>
        ConfirmacaoDoGoogle.Conferir(Identidade(Subject, Agora.AddMinutes(-5)), SemSenha, Agora).ShouldBeNull();

    [Fact]
    public void Conferir_EmitidaHaMaisDeCincoMinutos_NaoVale() =>
        ConfirmacaoDoGoogle.Conferir(Identidade(Subject, Agora.AddMinutes(-5).AddSeconds(-1)), SemSenha, Agora)
            .ShouldBe(ErrosDeConta.ConfirmacaoDoGoogleInvalida);

    [Fact]
    public void Conferir_OutraContaGoogle_NaoVale() =>
        ConfirmacaoDoGoogle.Conferir(Identidade("outro", Agora), SemSenha, Agora).ShouldBe(ErrosDeConta.ConfirmacaoDoGoogleInvalida);

    [Fact]
    public void Conferir_TokenInvalido_NaoVale() =>
        ConfirmacaoDoGoogle.Conferir(null, SemSenha, Agora).ShouldBe(ErrosDeConta.ConfirmacaoDoGoogleInvalida);

    [Fact]
    public void Conferir_ContaSemGoogleLigado_NaoVale() =>
        ConfirmacaoDoGoogle.Conferir(Identidade(Subject, Agora), SemSenha with { GoogleSubject = null }, Agora)
            .ShouldBe(ErrosDeConta.ConfirmacaoDoGoogleInvalida);

    private static IdentidadeDoGoogle Identidade(string subject, DateTimeOffset emitidoEm) =>
        new(subject, "muirenn@gmail.com", true, "Muirenn", emitidoEm);
}
