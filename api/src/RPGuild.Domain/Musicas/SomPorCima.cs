using System.Text.Json.Serialization;

namespace RPGuild.Domain.Musicas;

/// <summary>
/// Um som que toca por cima da música principal (chuva, taverna, trovão), sem parar nada.
/// </summary>
/// <param name="Volume">De 0 a 100, igual para todos: o equilíbrio que o mestre deu entre os sons.</param>
/// <param name="Repete">Fica em volta. Sem repetir, toca uma vez e some sozinho.</param>
public sealed record SomPorCima(
    [property: JsonPropertyName("trackId")] Guid MusicaId,
    [property: JsonPropertyName("volume")] int Volume,
    [property: JsonPropertyName("loop")] bool Repete,
    [property: JsonPropertyName("startedAt")] DateTimeOffset IniciadoEm)
{
    public const int MaximoPorVez = 4;
    public const int VolumeMaximo = 100;

    public bool Acabou(int duracaoMs, DateTimeOffset agora) => !Repete && (agora - IniciadoEm).TotalMilliseconds >= duracaoMs;
}
