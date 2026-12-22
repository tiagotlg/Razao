using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using static Razao.Api.IntegrationTests.ApiClientExtensions;

namespace Razao.Api.IntegrationTests;

/// <summary>
/// A garantia mais importante do app: um usuário nunca vê nem altera os dados de outro.
/// Para quem não é o dono, o dado simplesmente não existe: 404, e não 403, para nem confirmar que o Id é válido.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class UserIsolationTests(ApiFixture api) : IAsyncLifetime
{
    private HttpClient _ana = null!;
    private HttpClient _bia = null!;
    private Guid _anaAccount;
    private Guid _anaCategory;
    private Guid _anaExpense;

    /// <summary>Roda antes de cada teste: a Ana tem uma conta com R$ 100 e uma despesa de R$ 10; a Bia não tem nada.</summary>
    public async Task InitializeAsync()
    {
        _ana = await api.CreateUserAsync();
        _bia = await api.CreateUserAsync();
        _anaAccount = await _ana.CreateAccountAsync(initialBalance: 100);
        _anaCategory = await _ana.GetCategoryIdAsync("Mercado");
        _anaExpense = await _ana.CreateExpenseAsync(_anaAccount, 10, _anaCategory);
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task Lists_ShowOnlyOwnData()
    {
        Assert.Empty((await _bia.GetFromJsonAsync<List<Named>>("/api/accounts?includeArchived=true"))!);

        var transactions = await _bia.GetFromJsonAsync<JsonElement>("/api/transactions?page=1&pageSize=10");
        Assert.Equal(0, transactions.GetProperty("totalCount").GetInt32());

        // As duas têm o kit inicial, mas cada uma com as suas próprias categorias.
        var ana = (await _ana.GetFromJsonAsync<List<Named>>("/api/categories"))!;
        var bia = (await _bia.GetFromJsonAsync<List<Named>>("/api/categories"))!;
        Assert.Equal(ana.Select(c => c.Name).Order(), bia.Select(c => c.Name).Order());
        Assert.Empty(ana.Select(c => c.Id).Intersect(bia.Select(c => c.Id)));
    }

    [Fact]
    public async Task Dashboard_SumsOnlyOwnData()
    {
        Assert.Equal(0, await GetBalanceAsync(_bia));
        Assert.Equal(90, await GetBalanceAsync(_ana));
    }

    [Fact]
    public async Task Account_OfAnotherUser_IsNotFound()
    {
        var body = new { name = "Invadida", type = "Checking", initialBalance = 0 };

        AssertNotFound(await _bia.GetAsync($"/api/accounts/{_anaAccount}"));
        AssertNotFound(await _bia.PutAsJsonAsync($"/api/accounts/{_anaAccount}", body));
        AssertNotFound(await _bia.PostAsync($"/api/accounts/{_anaAccount}/archive", null));
        AssertNotFound(await _bia.DeleteAsync($"/api/accounts/{_anaAccount}"));
        AssertNotFound(await _bia.GetAsync($"/api/statement?accountId={_anaAccount}"));
        AssertNotFound(await _bia.GetAsync($"/api/dashboard?accountId={_anaAccount}"));
    }

    [Fact]
    public async Task Category_OfAnotherUser_IsNotFound()
    {
        AssertNotFound(await _bia.PutAsJsonAsync($"/api/categories/{_anaCategory}", new { name = "Invadida", icon = "tag", color = "#000000" }));
        AssertNotFound(await _bia.DeleteAsync($"/api/categories/{_anaCategory}"));

        // Nem usando a categoria da Ana num lançamento da própria Bia.
        var biaAccount = await _bia.CreateAccountAsync();
        AssertNotFound(await _bia.PostAsJsonAsync("/api/transactions", Expense(biaAccount, 5, _anaCategory)));
    }

    [Fact]
    public async Task Transaction_OfAnotherUser_IsNotFound()
    {
        // Categoria da própria Bia: o pedido é válido; o único problema é o lançamento ser da Ana
        var biaCategory = await _bia.GetCategoryIdAsync("Mercado");
        var body = new { categoryId = biaCategory, type = "Expense", amount = 999, date = Today, description = "Invadida" };

        AssertNotFound(await _bia.PutAsJsonAsync($"/api/transactions/{_anaExpense}", body));
        AssertNotFound(await _bia.DeleteAsync($"/api/transactions/{_anaExpense}"));
        Assert.Equal(90, await GetBalanceAsync(_ana));
    }

    [Fact]
    public async Task Transfer_ToAccountOfAnotherUser_IsNotFound()
    {
        var biaAccount = await _bia.CreateAccountAsync(initialBalance: 50);

        AssertNotFound(await _bia.PostAsJsonAsync("/api/transactions/transfers",
            new { fromAccountId = biaAccount, toAccountId = _anaAccount, amount = 5, date = Today }));
        AssertNotFound(await _bia.PostAsJsonAsync("/api/transactions/transfers",
            new { fromAccountId = _anaAccount, toAccountId = biaAccount, amount = 5, date = Today }));
        Assert.Equal(50, await GetBalanceAsync(_bia));
        Assert.Equal(90, await GetBalanceAsync(_ana));
    }

    [Fact]
    public async Task CreateTransaction_OnAccountOfAnotherUser_IsNotFound()
    {
        // Categoria da própria Bia: assim o único problema do pedido é a conta (que é da Ana)
        var biaCategory = await _bia.GetCategoryIdAsync("Mercado");
        AssertNotFound(await _bia.PostAsJsonAsync("/api/transactions", Expense(_anaAccount, 999, biaCategory)));
        Assert.Equal(90, await GetBalanceAsync(_ana));
    }

    [Fact]
    public async Task WithoutToken_IsUnauthorized()
    {
        using var anonymous = api.CreateAnonymousClient();

        foreach (var url in new[] { "/api/accounts", "/api/categories", "/api/transactions", "/api/statement", "/api/dashboard" })
            Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync(url)).StatusCode);
    }

    private static void AssertNotFound(HttpResponseMessage response) =>
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);

    private static async Task<decimal> GetBalanceAsync(HttpClient client)
    {
        var dashboard = await client.GetFromJsonAsync<JsonElement>("/api/dashboard");
        return dashboard.GetProperty("banking").GetProperty("summary").GetProperty("balance").GetDecimal();
    }
}
