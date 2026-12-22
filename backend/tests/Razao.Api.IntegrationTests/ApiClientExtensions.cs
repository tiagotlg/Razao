using System.Net.Http.Json;

namespace Razao.Api.IntegrationTests;

/// <summary>Atalhos para montar o cenário dos testes: criam um dado pela API e devolvem o Id.</summary>
internal static class ApiClientExtensions
{
    public static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Today);

    public static Task<Guid> CreateAccountAsync(this HttpClient client, decimal initialBalance = 0) =>
        client.CreateAsync("/api/accounts", new { name = "Conta", type = "Checking", initialBalance });

    public static Task<Guid> CreateExpenseAsync(this HttpClient client, Guid accountId, decimal amount, Guid categoryId) =>
        client.CreateAsync("/api/transactions", Expense(accountId, amount, categoryId));

    /// <summary>Corpo do POST /api/transactions para uma despesa de hoje (categoria é obrigatória).</summary>
    public static object Expense(Guid accountId, decimal amount, Guid? categoryId) =>
        new { accountId, categoryId, type = "Expense", amount, date = Today, description = "Compra" };

    public static async Task<Guid> GetCategoryIdAsync(this HttpClient client, string name)
    {
        var categories = await client.GetFromJsonAsync<List<Named>>("/api/categories");
        return categories!.Single(c => c.Name == name).Id;
    }

    private static async Task<Guid> CreateAsync(this HttpClient client, string url, object body)
    {
        var response = await client.PostAsJsonAsync(url, body);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<Created>())!.Id;
    }

    internal sealed record Named(Guid Id, string Name);
    private sealed record Created(Guid Id);
}
