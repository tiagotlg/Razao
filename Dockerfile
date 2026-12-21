# Imagem única do Razão: a API .NET entrega também o Angular já compilado.
# Funciona em qualquer lugar que rode Docker (Railway, Render, Azure, VPS...).
#   docker build -t razao --build-arg PRIMEUI_LICENSE=... .

# 1) Angular -> arquivos estáticos
FROM node:24-alpine AS web
WORKDIR /src/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
# Opcional: sem ela o app funciona, só aparece o selo de licença do PrimeUI.
ARG PRIMEUI_LICENSE=""
RUN PRIMEUI_LICENSE="$PRIMEUI_LICENSE" npm run build

# 2) API .NET -> publicação
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
# Os .csproj primeiro: se só o código mudar, o Docker reaproveita o restore (que é a parte lenta).
COPY backend/src/Razao.Domain/Razao.Domain.csproj backend/src/Razao.Domain/
COPY backend/src/Razao.Application/Razao.Application.csproj backend/src/Razao.Application/
COPY backend/src/Razao.Infrastructure/Razao.Infrastructure.csproj backend/src/Razao.Infrastructure/
COPY backend/src/Razao.Api/Razao.Api.csproj backend/src/Razao.Api/
RUN dotnet restore backend/src/Razao.Api/Razao.Api.csproj
COPY backend/src/ backend/src/
RUN dotnet publish backend/src/Razao.Api/Razao.Api.csproj -c Release -o /app --no-restore

# 3) Imagem final: só o runtime, sem SDK nem Node
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
# Fuso do Brasil: "hoje", "mês atual" e "data no futuro" seguem o relógio daqui, e não o UTC do servidor.
ENV TZ=America/Sao_Paulo \
    ASPNETCORE_ENVIRONMENT=Production \
    ASPNETCORE_HTTP_PORTS=8080
COPY --from=api /app ./
COPY --from=web /src/frontend/dist/razao-web/browser ./wwwroot
# Roda sem ser root (usuário "app", que já vem na imagem da Microsoft).
USER $APP_UID
EXPOSE 8080
ENTRYPOINT ["dotnet", "Razao.Api.dll"]
