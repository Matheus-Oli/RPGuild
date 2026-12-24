using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.Mvc.ModelBinding.Metadata;
using RPGuild.Application.Comum;
using RPGuild.Application.Conversas;
using RPGuild.Application.Rolagens;

namespace RPGuild.Api.Http;

/// <summary>
/// Os parâmetros de query com os nomes do contrato (<see cref="GlossarioDoContrato"/>): os requests de query são
/// records da Application, com as propriedades em português, e o model binding casa pelo nome da propriedade.
/// Aqui cada propriedade (e cada parâmetro do construtor do record) ganha o nome em inglês. O Swagger lê daqui também.
/// </summary>
public sealed class NomesDoContratoNaQuery : IBindingMetadataProvider
{
    // Os que têm outro nome na query: "Teste" é "check" no corpo, mas "search" no filtro do painel de rolagens.
    private static readonly Dictionary<(Type Tipo, string Propriedade), string> Excecoes = new()
    {
        [(typeof(PainelDeRolagensRequest), nameof(PainelDeRolagensRequest.Teste))] = NomesNaQuery.Busca,
        [(typeof(BuscarMensagensRequest), nameof(BuscarMensagensRequest.Texto))] = NomesNaQuery.Busca,
        [(typeof(ListarMensagensRequest), nameof(ListarMensagensRequest.Ate))] = "until",
    };

    public void CreateBindingMetadata(BindingMetadataProviderContext context)
    {
        var (tipo, nome) = context.Key.MetadataKind switch
        {
            ModelMetadataKind.Property => (context.Key.ContainerType, context.Key.Name),
            ModelMetadataKind.Parameter => (context.Key.ParameterInfo?.Member.DeclaringType, context.Key.ParameterInfo?.Name),
            _ => (null, null),
        };

        if (tipo is null || nome is null || tipo.Namespace?.StartsWith("RPGuild.Application", StringComparison.Ordinal) != true)
        {
            return;
        }

        // O parâmetro do construtor vem em camelCase ("naoLidas"); a propriedade, em PascalCase ("NaoLidas").
        var propriedade = char.ToUpperInvariant(nome[0]) + nome[1..];
        context.BindingMetadata.BinderModelName = Excecoes.TryGetValue((tipo, propriedade), out var excecao)
            ? excecao
            : GlossarioDoContrato.Instancia.ConvertName(propriedade);
    }
}
