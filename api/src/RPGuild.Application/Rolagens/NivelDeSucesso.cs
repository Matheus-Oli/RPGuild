namespace RPGuild.Application.Rolagens;

/// <summary>
/// Os níveis de sucesso do d100 do Call of Cthulhu (7ª edição). As mesmas contas estão no front
/// (<c>web/src/features/fichas/sistemas/coc/niveis.ts</c>): mudou uma, mude a outra.
/// </summary>
public static class NivelDeSucesso
{
    public const string Critico = "critical";
    public const string Extremo = "extreme";
    public const string Dificil = "hard";
    public const string Normal = "regular";
    public const string Fracasso = "failure";
    public const string Desastre = "fumble";

    public const int ValorMaximo = 999;

    /// <summary>
    /// As dificuldades que o mestre pode pedir: o teste só passa se chegar ao nível.
    /// </summary>
    public static readonly string[] Dificuldades = [Normal, Dificil, Extremo];

    /// <summary>
    /// 01 é crítico; 100 é desastre, e de 96 a 100 também quando o valor é menor que 50. Fora isso: até um quinto do
    /// valor, extremo; até a metade, difícil; até o valor, normal; acima, fracasso (arredondando para baixo).
    /// </summary>
    public static string Calcular(int rolado, int valor)
    {
        if (rolado == 1)
        {
            return Critico;
        }

        if (rolado >= 100 || (valor < 50 && rolado >= 96))
        {
            return Desastre;
        }

        return Faixa(rolado, valor);
    }

    /// <summary>
    /// O nível depois de gastar Sorte: o resultado baixa 1 para 1 (até 01), mas nunca vira crítico. Quem chama confere
    /// antes que o resultado original não é crítico nem desastre.
    /// </summary>
    public static string ComSorte(int rolado, int valor, int pontos) => Faixa(Math.Max(rolado - pontos, 1), valor);

    private static string Faixa(int rolado, int valor) =>
        rolado <= valor / 5 ? Extremo : rolado <= valor / 2 ? Dificil : rolado <= valor ? Normal : Fracasso;

    public static bool Passou(string nivel) => nivel is Critico or Extremo or Dificil or Normal;
}
