# Build context is the repository root (see render.yaml), so global.json pins the same SDK as CI.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
ARG BUILD_CONFIGURATION=Release
WORKDIR /src
COPY global.json ./
COPY Quests.Server/Quests.Server.csproj Quests.Server/
RUN dotnet restore Quests.Server/Quests.Server.csproj
COPY Quests.Server/ Quests.Server/
RUN dotnet publish Quests.Server/Quests.Server.csproj -c $BUILD_CONFIGURATION -o /app/publish --no-restore /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
# ASP.NET listens on 8080 in the official images; render.yaml pins the same port.
EXPOSE 8080
USER $APP_UID
COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "Quests.Server.dll"]
