# syntax=docker/dockerfile:1

# Build roda sempre na arquitetura do runner (rápido) e publica para a arquitetura de destino (amd64 ou arm64).
FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG TARGETARCH
WORKDIR /src

# Primeiro só os .csproj, para o restore ficar em cache enquanto as dependências não mudam.
COPY global.json Directory.Build.props ./
COPY src/RPGuild.Domain/RPGuild.Domain.csproj src/RPGuild.Domain/
COPY src/RPGuild.Application/RPGuild.Application.csproj src/RPGuild.Application/
COPY src/RPGuild.Infrastructure/RPGuild.Infrastructure.csproj src/RPGuild.Infrastructure/
COPY src/RPGuild.Api/RPGuild.Api.csproj src/RPGuild.Api/
RUN dotnet restore src/RPGuild.Api/RPGuild.Api.csproj -a $TARGETARCH

COPY src/ src/
# Seed do Conteúdo D&D: o publish copia os JSONs para /app/seed/dnd (ConteudoDnd:Pasta).
COPY seed/dnd/ seed/dnd/
RUN dotnet publish src/RPGuild.Api/RPGuild.Api.csproj \
    -c Release -a $TARGETARCH --no-restore -o /app/publish /p:UseAppHost=false
# Pasta vazia que vira /data/musicas na imagem final (lá não há RUN, para não emular a outra arquitetura).
RUN mkdir -p /vazia

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app

# Configuração só por variáveis de ambiente (ver deploy/.env.example); nada de segredo na imagem.
# Memória para VM de 1 GB (a API roda com mem_limit de 600m no Compose):
# - Server GC desligado e GC concorrente desligado (menos threads e memória);
# - o teto do heap é 70% do limite do contêiner (o valor é lido em hexadecimal: 46 = 70);
# - TieredPGO desligado (sem a instrumentação extra do JIT); sem diagnóstico via IPC.
ENV ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=8080 \
    DOTNET_gcServer=0 \
    DOTNET_gcConcurrent=0 \
    DOTNET_GCHeapHardLimitPercent=46 \
    DOTNET_TieredPGO=0 \
    DOTNET_EnableDiagnostics=0

COPY --from=build /app/publish .
COPY --chmod=755 healthcheck.sh /usr/local/bin/healthcheck.sh
# Músicas das campanhas: o volume do Compose nasce com o dono desta pasta, o usuário "app" (1654), que grava nele.
COPY --from=build --chown=1654:1654 /vazia/ /data/musicas/
ENV Musicas__Pasta=/data/musicas

# A imagem já traz o usuário "app" (sem privilégios).
USER $APP_UID
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 CMD ["healthcheck.sh"]

ENTRYPOINT ["dotnet", "RPGuild.Api.dll"]
