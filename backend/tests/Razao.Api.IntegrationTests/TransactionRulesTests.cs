using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using static Razao.Api.IntegrationTests.ApiClientExtensions;

namespace Razao.Api.IntegrationTests;

/// <summary>Regras de lançamento que valem pela API: categoria obrigatória e observações nas transferências.</summary>
[Collection(ApiCollection.Name)]
public sealed class TransactionRulesTests(ApiFixture api) : IAsyncLifetime
{
    private HttpClient _user = null!;
    private Guid _account;

    public async Task InitializeAsync()
    {
        _user = await api.CreateUserAsync();
        _account = await _user.CreateAccountAsync(initialBalance: 100);
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task CreateExpense_WithoutCategory_IsRefused()
    {
        var response = await _user.PostAsJsonAsync("/api/transactions", Expense(_account, 10, categoryId: null));

        await AssertCategoryRequiredAsync(response);
    }

    [Fact]
    public async Task UpdateExpense_RemovingCategory_IsRefused()
    {
        var expense = await _user.CreateExpenseAsync(_account, 10, await _user.GetCategoryIdAsync("Mercado"));

        var response = await _user.PutAsJsonAsync($"/api/transactions/{expense}",
            new { categoryId = (Guid?)null, type = "Expense", amount = 10, date = Today, description = "Compra" });

        await AssertCategoryRequiredAsync(response);
    }

    [Fact]
    public async Task Transfer_KeepsNotes_OnBothLegs()
    {
        var savings = await _user.CreateAccountAsync();

        var response = await _user.PostAsJsonAsync("/api/transactions/transfers",
            new { fromAccountId = _account, toAccountId = savings, amount = 30, date = Today, notes = "Reserva" });
        response.EnsureSuccessStatusCode();

        var page = await _user.GetFromJsonAsync<JsonElement>("/api/transactions?page=1&pageSize=10");
        var notes = page.GetProperty("items").EnumerateArray().Select(t => t.GetProperty("notes").GetString()).ToList();
        Assert.Equal(["Reserva", "Reserva"], notes);
    }

    private static async Task AssertCategoryRequiredAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Escolha a categoria.", await response.Content.ReadAsStringAsync());
    }
}
