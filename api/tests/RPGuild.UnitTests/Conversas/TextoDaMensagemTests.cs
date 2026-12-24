using System.Text.RegularExpressions;
using RPGuild.Application.Conversas;

namespace RPGuild.UnitTests.Conversas;

public sealed class TextoDaMensagemTests
{
    [Theory]
    [InlineData("👍")]
    [InlineData("👍🏽")]
    [InlineData("❤️")]
    [InlineData("👨‍👩‍👧‍👦")]
    [InlineData("🇧🇷")]
    [InlineData("🏴󠁧󠁢󠁥󠁮󠁧󠁿")]
    [InlineData("1️⃣")]
    [InlineData("‼️")]
    public void Emoji_UmSo_Vale(string emoji) => EmojiDaReacao.EhValido(emoji).ShouldBeTrue();

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("a")]
    [InlineData("1")]
    [InlineData("👍👍")]
    [InlineData("👍a")]
    [InlineData("<b>")]
    [InlineData("é")]
    [InlineData("👍\u0301")]
    [InlineData("\uD83D")]
    public void Emoji_TextoOuMaisDeUm_NaoVale(string? emoji) => EmojiDaReacao.EhValido(emoji).ShouldBeFalse();

    [Fact]
    public void Mencoes_PegaONick_ENaoOEmail() =>
        Mencoes.Nicks("@Ana_1, fala com (@pedro) e @pedro: contato@site.com @oi @nick_grande_demais_para_valer")
            .ShouldBe(["ana_1", "pedro"]);

    [Theory]
    [InlineData("sessao", "Uma SESSÃO")]
    [InlineData("ação", "acao")]
    [InlineData("a.b", "a.b")]
    [InlineData("(1+1)", "conta (1+1)")]
    public void Busca_CasaSemAcento(string busca, string texto) =>
        Regex.IsMatch(texto, BuscaSemAcento.Padrao(busca), RegexOptions.IgnoreCase).ShouldBeTrue();

    [Fact]
    public void Busca_NaoEUmaExpressao() => Regex.IsMatch("axb", BuscaSemAcento.Padrao("a.b"), RegexOptions.IgnoreCase).ShouldBeFalse();
}
