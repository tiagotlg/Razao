using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using static Razao.Api.IntegrationTests.ApiClientExtensions;

namespace Razao.Api.IntegrationTests;

/// <summary>Convite e nova senha, do link gerado pelo administrador até o login.</summary>
[Collection(ApiCollection.Name)]
public sealed class InvitationTests(ApiFixture api)
{
    private readonly HttpClient _anonymous = api.CreateAnonymousClient();

    [Fact]
    public async Task InvitedUser_CreatesPassword_AndLogsIn_WithDefaultCategories()
    {
        var (email, token) = await InviteAsync();

        Assert.Equal(HttpStatusCode.OK, (await AcceptAsync(token)).StatusCode);

        var user = await api.LoginAsync(email, ApiFixture.Password);
        Assert.NotEmpty((await user.GetFromJsonAsync<List<Named>>("/api/categories"))!);
        var me = await user.GetFromJsonAsync<JsonElement>("/api/auth/me");
        Assert.Equal(email, me.GetProperty("email").GetString());
        Assert.False(me.GetProperty("isAdmin").GetBoolean());
    }

    [Fact]
    public async Task Invitation_WorksOnlyOnce()
    {
        var (_, token) = await InviteAsync();
        await AcceptAsync(token);

        Assert.Equal(HttpStatusCode.Conflict, (await AcceptAsync(token)).StatusCode);
    }

    [Fact]
    public async Task WeakPassword_IsRefused_AndInvitationStillWorks()
    {
        var (_, token) = await InviteAsync();

        var refused = await AcceptAsync(token, "fraca");
        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
        Assert.Contains("pelo menos 8", (await refused.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("detail").GetString());

        Assert.Equal(HttpStatusCode.OK, (await AcceptAsync(token)).StatusCode);
    }

    [Fact]
    public async Task InvitingAgain_InvalidatesThePreviousLink()
    {
        var (email, oldToken) = await InviteAsync();
        var (_, newToken) = await InviteAsync(email);

        Assert.Equal(HttpStatusCode.NotFound, (await AcceptAsync(oldToken)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await AcceptAsync(newToken)).StatusCode);
    }

    [Fact]
    public async Task RevokedInvitation_DoesNotWork()
    {
        var (email, token) = await InviteAsync();
        var overview = await api.Admin.GetFromJsonAsync<JsonElement>("/api/users");
        var id = overview.GetProperty("pendingInvitations").EnumerateArray()
            .Single(i => i.GetProperty("email").GetString() == email).GetProperty("id").GetGuid();

        Assert.Equal(HttpStatusCode.NoContent, (await api.Admin.DeleteAsync($"/api/users/invitations/{id}")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await AcceptAsync(token)).StatusCode);
    }

    [Fact]
    public async Task OnlyAdmin_ManagesUsers_AndPublicRegistrationIsClosed()
    {
        var user = await api.CreateUserAsync();

        Assert.Equal(HttpStatusCode.Forbidden, (await user.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.PostAsJsonAsync("/api/users/invitations", new { email = "x@teste.local" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await user.PostAsync("/api/users/qualquer/password-reset", null)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.GetAsync("/api/users")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _anonymous.PostAsJsonAsync("/api/auth/register",
            new { email = "intruso@teste.local", password = ApiFixture.Password })).StatusCode);
    }

    [Fact]
    public async Task PasswordReset_ChangesPassword_AndCodeWorksOnlyOnce()
    {
        const string newPassword = "Outra@Senha2";
        var (email, token) = await InviteAsync();
        await AcceptAsync(token);

        var overview = await api.Admin.GetFromJsonAsync<JsonElement>("/api/users");
        var userId = overview.GetProperty("users").EnumerateArray()
            .Single(u => u.GetProperty("email").GetString() == email).GetProperty("id").GetString();
        var reset = await api.Admin.PostAsync($"/api/users/{userId}/password-reset", null);
        var code = (await reset.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("code").GetString();

        Assert.Equal(HttpStatusCode.NoContent, (await ResetAsync(code, newPassword)).StatusCode);
        await api.LoginAsync(email, newPassword);
        Assert.Equal(HttpStatusCode.Unauthorized, (await _anonymous.PostAsJsonAsync("/api/auth/login",
            new { email, password = ApiFixture.Password })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await ResetAsync(code, "Mais@Uma3")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await ResetAsync("codigo-invalido", newPassword)).StatusCode);
    }

    private async Task<(string Email, string Token)> InviteAsync(string? email = null)
    {
        email ??= $"{Guid.NewGuid():N}@teste.local";
        var response = await api.Admin.PostAsJsonAsync("/api/users/invitations", new { email });
        response.EnsureSuccessStatusCode();
        return (email, (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("token").GetString()!);
    }

    private Task<HttpResponseMessage> AcceptAsync(string token, string password = ApiFixture.Password) =>
        _anonymous.PostAsJsonAsync("/api/auth/accept-invitation", new { token, password });

    private Task<HttpResponseMessage> ResetAsync(string? code, string newPassword) =>
        _anonymous.PostAsJsonAsync("/api/auth/reset-password", new { code, newPassword });
}
