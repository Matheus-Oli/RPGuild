using Microsoft.Extensions.Time.Testing;
using RPGuild.Application.Campanhas;
using RPGuild.Application.Voz;

namespace RPGuild.UnitTests.Voz;

public class SalasDeVozTests
{
    private static readonly Guid Campanha = Guid.NewGuid();

    private readonly FakeTimeProvider _relogio = new(new DateTimeOffset(2026, 12, 24, 20, 0, 0, TimeSpan.Zero));
    private readonly SalasDeVoz _salas;

    public SalasDeVozTests() => _salas = new SalasDeVoz(_relogio);

    private static PessoaDaCampanhaResponse Pessoa(string nome) => new(Guid.NewGuid(), nome, nome.ToLowerInvariant(), null);

    private EntradaNaSala Entrar(PessoaDaCampanhaResponse quem, string peer, bool voltando = false, Guid? campanha = null) =>
        _salas.Entrar(campanha ?? Campanha, quem, peer, mudo: false, semSom: false, voltando, $"conexao-{peer}");

    private string[] Peers(Guid? campanha = null) => [.. _salas.Participantes(campanha ?? Campanha).Select(p => p.PeerId)];

    [Fact]
    public void Entrar_SoAPrimeiraPessoaAbreAChamada()
    {
        Entrar(Pessoa("Ana"), "a").Abriu.ShouldBeTrue();
        Entrar(Pessoa("Pedro"), "b").Abriu.ShouldBeFalse();

        Peers().ShouldBe(["a", "b"]);
    }

    [Fact]
    public void Entrar_NaNona_DizQueEstaCheia_MasQuemJaEstavaTrocaDeAba()
    {
        var pessoas = Enumerable.Range(0, SalasDeVoz.MaximoDePessoas).Select(i => Pessoa($"P{i}")).ToList();
        for (var i = 0; i < pessoas.Count; i++)
        {
            Entrar(pessoas[i], $"p{i}").Resultado.ShouldBe(ResultadoDaEntrada.Entrou);
        }

        Entrar(Pessoa("Nona"), "nona").Resultado.ShouldBe(ResultadoDaEntrada.Cheia);
        Entrar(pessoas[0], "outra-aba").Resultado.ShouldBe(ResultadoDaEntrada.Entrou);

        Peers().Length.ShouldBe(SalasDeVoz.MaximoDePessoas);
        Peers().ShouldNotContain("p0");
    }

    [Fact]
    public void Entrar_PorOutraAbaOuOutraCampanha_SaiDeOndeEstava()
    {
        var ana = Pessoa("Ana");
        var outra = Guid.NewGuid();
        Entrar(ana, "a1");

        var entrada = Entrar(ana, "a2", campanha: outra);

        entrada.Saidas.ShouldBe([new SaidaDaSala(Campanha, "conexao-a1")]);
        Peers().ShouldBeEmpty();
        Peers(outra).ShouldBe(["a2"]);
        Entrar(ana, "a1", voltando: true).Resultado.ShouldBe(ResultadoDaEntrada.EmOutraAba, "a aba antiga não toma o lugar da nova");
    }

    [Fact]
    public void Entrar_ComOPeerDeOutraPessoa_NaoEntra()
    {
        Entrar(Pessoa("Ana"), "a");

        Entrar(Pessoa("Pedro"), "a").Resultado.ShouldBe(ResultadoDaEntrada.Invalida);
        _salas.Participantes(Campanha).ShouldHaveSingleItem().Nome.ShouldBe("Ana");
    }

    [Fact]
    public void Caiu_SoSaiDepoisDaTolerancia_ESeNaoVoltou()
    {
        var ana = Pessoa("Ana");
        Entrar(ana, "a");

        _salas.Caiu("conexao-a").ShouldBe((Campanha, "a"));
        _salas.TirarSeNaoVoltou(Campanha, "a").ShouldBeFalse();
        _salas.Entrar(Campanha, ana, "a", mudo: true, semSom: true, voltando: true, "conexao-nova").ShouldBe(new(ResultadoDaEntrada.Entrou));
        _relogio.Advance(SalasDeVoz.Tolerancia);
        _salas.TirarSeNaoVoltou(Campanha, "a").ShouldBeFalse("voltou por outra conexão");
        _salas.Participantes(Campanha).ShouldHaveSingleItem().Mudo.ShouldBeTrue();

        _salas.Caiu("conexao-nova");
        _relogio.Advance(SalasDeVoz.Tolerancia);
        _salas.TirarSeNaoVoltou(Campanha, "a").ShouldBeTrue();
        Peers().ShouldBeEmpty();
    }

    [Fact]
    public void Voltar_DepoisDeAApiReiniciar_EntraSemAbrirDeNovo()
    {
        var entrada = Entrar(Pessoa("Ana"), "a", voltando: true);

        entrada.Resultado.ShouldBe(ResultadoDaEntrada.Entrou);
        entrada.Abriu.ShouldBeFalse();
    }

    [Fact]
    public void Caminho_SoEntreQuemEstaNaMesmaChamada()
    {
        Entrar(Pessoa("Ana"), "a");
        Entrar(Pessoa("Pedro"), "b");
        Entrar(Pessoa("Clara"), "c", campanha: Guid.NewGuid());

        _salas.Caminho("conexao-a", "b").ShouldBe((Campanha, "a", "conexao-b"));
        _salas.Caminho("conexao-c", "a").ShouldBeNull();
        _salas.Caminho("conexao-de-fora", "a").ShouldBeNull();
        _salas.Caiu("conexao-b");
        _salas.Caminho("conexao-a", "b").ShouldBeNull();
    }

    [Fact]
    public void PodeAvisar_UmaVezACadaIntervalo_ESoComAlguemDentro()
    {
        _salas.PodeAvisar(Campanha).ShouldBeFalse();
        Entrar(Pessoa("Ana"), "a");
        _salas.PodeAvisar(Campanha).ShouldBeTrue();
        _salas.PodeAvisar(Campanha).ShouldBeFalse();
        _relogio.Advance(SalasDeVoz.IntervaloEntreAvisos);
        _salas.PodeAvisar(Campanha).ShouldBeTrue();
    }
}
