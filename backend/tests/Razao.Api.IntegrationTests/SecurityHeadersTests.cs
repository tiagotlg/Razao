using System.Net.Http.Json;
using Razao.Api.Extensions;

namespace Razao.Api.IntegrationTests;

[Collection(ApiCollection.Name)]
public sealed class SecurityHeadersTests(ApiFixture api)
{
    [Theory]
    [InlineData("/health")]          // resposta de sucesso
    [InlineData("/api/accounts")]    // 401 sem login: o cabeçalho vale até nos erros
    public async Task Responses_CarryTheSecurityHeaders(string url)
    {
        using var client = api.CreateAnonymousClient();
        var response = await client.GetAsync(url);

        Assert.Equal(SecurityHeaders.ContentSecurityPolicy, response.Headers.GetValues("Content-Security-Policy").Single());
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
        Assert.Equal("no-referrer", response.Headers.GetValues("Referrer-Policy").Single());
    }

    [Fact]
    public async Task Cors_DoesNotAllowOtherSites()
    {
        using var client = api.CreateAnonymousClient();
        var request = new HttpRequestMessage(HttpMethod.Options, "/api/auth/login");
        request.Headers.Add("Origin", "https://site-malicioso.example");
        request.Headers.Add("Access-Control-Request-Method", "POST");

        var response = await client.SendAsync(request);

        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }
}
