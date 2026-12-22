using System.Net.Http.Headers;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Razao.Application.Abstractions;
using Testcontainers.PostgreSql;

namespace Razao.Api.IntegrationTests;

/// <summary>
/// Sobe a API de verdade contra um PostgreSQL descartável (container Docker criado só para os testes).
/// O banco de desenvolvimento não é tocado. Precisa do Docker Desktop aberto.
/// </summary>
public sealed class ApiFixture : IAsyncLifetime
{
    public const string Password = "Senha@DeTeste1"; // só existe dentro do container descartável
    private const string AdminEmail = "admin@teste.local";

    private readonly PostgreSqlContainer _postgres = new PostgreSqlBuilder("postgres:18-alpine").Build(); // a mesma versão do Railway
    private WebApplicationFactory<Program> _factory = null!;

    /// <summary>Cliente logado como o administrador (o e-mail de Admin:Email).</summary>
    public HttpClient Admin { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        await _postgres.StartAsync();

        // Em Development a API aplica as migrations ao subir.
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(host => host
            .UseEnvironment("Development")
            .UseSetting("ConnectionStrings:Database", _postgres.GetConnectionString())
            .UseSetting("Admin:Email", AdminEmail)
            .UseSetting("RateLimits:AuthPerMinute", "1000")); // os testes fazem muitos logins seguidos

        Admin = await CreateUserAsync(AdminEmail);
    }

    /// <summary>Cria um usuário novo (com as categorias iniciais) e devolve um HttpClient já logado como ele.</summary>
    public async Task<HttpClient> CreateUserAsync(string? email = null)
    {
        email ??= $"{Guid.NewGuid():N}@teste.local";

        await using (var scope = _factory.Services.CreateAsyncScope())
        {
            var created = await scope.ServiceProvider.GetRequiredService<IUserAccounts>().CreateAsync(email, Password);
            Assert.True(created.IsSuccess, created.Error?.Description);
        }

        return await LoginAsync(email, Password);
    }

    public async Task<HttpClient> LoginAsync(string email, string password)
    {
        var client = _factory.CreateClient();
        var login = await client.PostAsJsonAsync("/api/auth/login", new { email, password });
        login.EnsureSuccessStatusCode();
        var token = await login.Content.ReadFromJsonAsync<LoginResponse>();
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token!.AccessToken);
        return client;
    }

    public HttpClient CreateAnonymousClient() => _factory.CreateClient();

    public async Task DisposeAsync()
    {
        await _factory.DisposeAsync();
        await _postgres.DisposeAsync();
    }

    private sealed record LoginResponse(string AccessToken);
}

/// <summary>Um container só para todas as classes de teste (subir um por classe seria lento).</summary>
[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Name = "Api";
}
