using System.Net;
using System.Net.Http.Json;
using System.Text.Json;

namespace Razao.Api.IntegrationTests;

/// <summary>
/// O que pode ser excluído e quando. As regras puras estão nos testes de domínio; aqui conferimos o que
/// depende do banco: se existe histórico, qual é o saldo calculado e se a exclusão foi definitiva ou soft delete.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class DeletionRulesTests(ApiFixture api) : IAsyncLifetime
{
    private HttpClient _user = null!;

    public async Task InitializeAsync() => _user = await api.CreateUserAsync();

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task DeleteAccount_WithoutHistory_IsAllowed_EvenActiveAndWithBalance()
    {
        var account = await _user.CreateAccountAsync(initialBalance: 100);

        var response = await _user.DeleteAsync($"/api/accounts/{account}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _user.GetAsync($"/api/accounts/{account}")).StatusCode);
    }

    [Fact]
    public async Task DeleteAccount_WithHistory_NeedsArchivedAndZeroBalance_ThenSoftDeletes()
    {
        // Conta antiga: R$ 100 iniciais - R$ 40 transferidos = saldo de R$ 60, e agora ela tem histórico.
        var oldAccount = await _user.CreateAccountAsync(initialBalance: 100);
        var savings = await _user.CreateAccountAsync();
        await _user.TransferAsync(oldAccount, savings, 40);

        await AssertConflictAsync(await _user.DeleteAsync($"/api/accounts/{oldAccount}"), "Account.MustBeArchivedToDelete");
        (await _user.PostAsync($"/api/accounts/{oldAccount}/archive", null)).EnsureSuccessStatusCode();
        await AssertConflictAsync(await _user.DeleteAsync($"/api/accounts/{oldAccount}"), "Account.BalanceNotZero");
        await _user.TransferAsync(oldAccount, savings, 60);

        var response = await _user.DeleteAsync($"/api/accounts/{oldAccount}");
        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);

        // Prova do soft delete: a poupança ainda sabe que as duas transferências vieram de uma conta excluída.
        var entries = await _user.GetStatementEntriesAsync(savings);
        Assert.Equal(2, entries.Count);
        Assert.All(entries, entry => Assert.True(entry.CounterpartDeleted));
    }

    [Fact]
    public async Task DeleteCategory_InUse_IsRefused()
    {
        var category = await CreateCategoryInUseAsync();

        await AssertConflictAsync(await _user.DeleteAsync($"/api/categories/{category}"), "Category.InUse");

        Assert.Equal(category, await _user.GetCategoryIdAsync("Mercado")); // continua na lista
    }

    [Fact]
    public async Task UpdateCategory_InUse_RefusesNewName_ButAllowsIconAndColor()
    {
        var category = await CreateCategoryInUseAsync();
        var url = $"/api/categories/{category}";

        await AssertConflictAsync(
            await _user.PutAsJsonAsync(url, new { name = "Feira", icon = "tag", color = "#000000" }), "Category.NameLocked");
        (await _user.PutAsJsonAsync(url, new { name = "Mercado", icon = "star", color = "#123456" })).EnsureSuccessStatusCode();

        var categories = await _user.GetFromJsonAsync<List<CategoryItem>>("/api/categories");
        Assert.Equal(new CategoryItem(category, "Mercado", "star", "#123456"), categories!.Single(c => c.Id == category));
    }

    /// <summary>"Mercado" com uma despesa lançada.</summary>
    private async Task<Guid> CreateCategoryInUseAsync()
    {
        var account = await _user.CreateAccountAsync();
        var category = await _user.GetCategoryIdAsync("Mercado");
        await _user.CreateExpenseAsync(account, 10, category);
        return category;
    }

    /// <summary>Confere o 409 e o código do erro: várias regras respondem 409, e o código diz qual delas recusou.</summary>
    private static async Task AssertConflictAsync(HttpResponseMessage response, string code)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(code, problem.GetProperty("code").GetString());
    }

    private sealed record CategoryItem(Guid Id, string Name, string Icon, string Color);
}
