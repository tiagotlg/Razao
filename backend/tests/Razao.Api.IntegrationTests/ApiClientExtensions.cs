using System.Net.Http.Json;

namespace Razao.Api.IntegrationTests;

/// <summary>Atalhos para montar o cenário dos testes: criam um dado pela API e devolvem o Id.</summary>
internal static class ApiClientExtensions
{
    public static readonly DateOnly Today = DateOnly.FromDateTime(DateTime.Today);
    public static readonly DateOnly LastDayOfPreviousMonth = new DateOnly(Today.Year, Today.Month, 1).AddDays(-1);

    public static Task<Guid> CreateAccountAsync(this HttpClient client, decimal initialBalance = 0) =>
        client.CreateAsync("/api/accounts", new { name = "Conta", type = "Checking", initialBalance });

    public static Task<Guid> CreateExpenseAsync(this HttpClient client, Guid accountId, decimal amount, Guid categoryId, DateOnly? date = null) =>
        client.CreateAsync("/api/transactions", Expense(accountId, amount, categoryId, date));

    public static Task<Guid> CreateIncomeAsync(this HttpClient client, Guid accountId, decimal amount, Guid categoryId) =>
        client.CreateAsync("/api/transactions", new { accountId, categoryId, type = "Income", amount, date = Today, description = "Recebimento" });

    /// <summary>Corpo do POST /api/transactions para uma despesa (categoria é obrigatória). Sem data = hoje.</summary>
    public static object Expense(Guid accountId, decimal amount, Guid? categoryId, DateOnly? date = null) =>
        new { accountId, categoryId, type = "Expense", amount, date = date ?? Today, description = "Compra" };

    public static async Task TransferAsync(this HttpClient client, Guid fromAccountId, Guid toAccountId, decimal amount)
    {
        var response = await client.PostAsJsonAsync("/api/transactions/transfers",
            new { fromAccountId, toAccountId, amount, date = Today });
        response.EnsureSuccessStatusCode();
    }

    /// <summary>Lançamentos da conta (inclui as pernas de transferência).</summary>
    public static async Task<List<TransactionItem>> GetTransactionsAsync(this HttpClient client, Guid accountId) =>
        (await client.GetFromJsonAsync<TransactionPage>($"/api/transactions?accountId={accountId}&page=1&pageSize=50"))!.Items;

    /// <summary>Linhas do extrato da conta no mês atual (em transferências, dizem qual é a outra conta).</summary>
    public static async Task<List<StatementEntry>> GetStatementEntriesAsync(this HttpClient client, Guid accountId) =>
        (await client.GetFromJsonAsync<Statement>($"/api/statement?accountId={accountId}"))!.Days.SelectMany(d => d.Entries).ToList();

    /// <summary>Saldo atual de uma conta, como aparece na tela Contas.</summary>
    public static async Task<decimal> GetAccountBalanceAsync(this HttpClient client, Guid accountId) =>
        (await client.GetFromJsonAsync<AccountBalance>($"/api/accounts/{accountId}"))!.CurrentBalance;

    /// <summary>Os cards do dashboard no mês atual, em "Todas as contas".</summary>
    public static async Task<Summary> GetSummaryAsync(this HttpClient client) =>
        (await client.GetFromJsonAsync<Dashboard>("/api/dashboard"))!.Banking.Summary;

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
    internal sealed record TransactionItem(Guid Id, string Type, decimal SignedAmount);
    internal sealed record StatementEntry(Guid Id, decimal SignedAmount, Guid? CounterpartAccountId, bool CounterpartDeleted);
    internal sealed record Summary(decimal Balance, decimal Income, decimal Expense, decimal Result);

    private sealed record Created(Guid Id);
    private sealed record TransactionPage(List<TransactionItem> Items);
    private sealed record Statement(List<StatementDay> Days);
    private sealed record StatementDay(List<StatementEntry> Entries);
    private sealed record AccountBalance(decimal CurrentBalance);
    private sealed record Dashboard(Banking Banking);
    private sealed record Banking(Summary Summary);
}
