using static Razao.Api.IntegrationTests.ApiClientExtensions;

namespace Razao.Api.IntegrationTests;

/// <summary>
/// O dinheiro bate? O saldo nunca é gravado: é sempre calculado no PostgreSQL a partir dos lançamentos.
/// Por isso estes testes passam pela API e pelo banco de verdade.
/// </summary>
[Collection(ApiCollection.Name)]
public sealed class BalanceTests(ApiFixture api) : IAsyncLifetime
{
    private HttpClient _user = null!;
    private Guid _checking;
    private Guid _savings;
    private Guid _groceries;
    private Guid _salary;

    /// <summary>Roda antes de cada teste: um usuário novo com R$ 100 na conta-corrente e R$ 50 na poupança.</summary>
    public async Task InitializeAsync()
    {
        _user = await api.CreateUserAsync();
        _checking = await _user.CreateAccountAsync(initialBalance: 100);
        _savings = await _user.CreateAccountAsync(initialBalance: 50);
        _groceries = await _user.GetCategoryIdAsync("Mercado");
        _salary = await _user.GetCategoryIdAsync("Salário");
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task AccountBalance_IsInitialPlusIncomeMinusExpenses()
    {
        await _user.CreateIncomeAsync(_checking, 1000, _salary);
        await _user.CreateExpenseAsync(_checking, 250.75m, _groceries);
        await _user.CreateExpenseAsync(_checking, 49.25m, _groceries);

        Assert.Equal(800, await _user.GetAccountBalanceAsync(_checking)); // 100 + 1000 - 250,75 - 49,25
        Assert.Equal(50, await _user.GetAccountBalanceAsync(_savings));   // a outra conta não muda
    }

    [Fact]
    public async Task Transfer_MovesAccountBalances_ButIsNeutralInAllAccounts()
    {
        await _user.CreateIncomeAsync(_checking, 20, _salary);
        await _user.CreateExpenseAsync(_checking, 10, _groceries);
        var before = await _user.GetSummaryAsync();

        await _user.TransferAsync(_checking, _savings, 30);

        Assert.Equal(80, await _user.GetAccountBalanceAsync(_checking)); // 100 + 20 - 10 - 30
        Assert.Equal(80, await _user.GetAccountBalanceAsync(_savings));  // 50 + 30

        // Records comparam por valor: saldo, receitas, despesas e resultado precisam ser os mesmos.
        Assert.Equal(new Summary(Balance: 160, Income: 20, Expense: 10, Result: 10), before);
        Assert.Equal(before, await _user.GetSummaryAsync());
    }

    [Theory]
    [InlineData("TransferOut")]
    [InlineData("TransferIn")]
    public async Task DeleteTransfer_ByEitherLeg_RemovesBothAndRestoresBalances(string deletedLeg)
    {
        await _user.TransferAsync(_checking, _savings, 30);
        var account = deletedLeg == "TransferOut" ? _checking : _savings;
        var leg = Assert.Single(await _user.GetTransactionsAsync(account));
        Assert.Equal(deletedLeg, leg.Type);

        (await _user.DeleteAsync($"/api/transactions/{leg.Id}")).EnsureSuccessStatusCode();

        Assert.Empty(await _user.GetTransactionsAsync(_checking));
        Assert.Empty(await _user.GetTransactionsAsync(_savings));
        Assert.Equal(100, await _user.GetAccountBalanceAsync(_checking));
        Assert.Equal(50, await _user.GetAccountBalanceAsync(_savings));
    }

    [Fact]
    public async Task ExpenseFromPreviousMonth_CountsInBalance_ButNotInMonthExpenses()
    {
        await _user.CreateExpenseAsync(_checking, 40, _groceries, LastDayOfPreviousMonth);
        await _user.CreateExpenseAsync(_checking, 10, _groceries);

        var summary = await _user.GetSummaryAsync();

        Assert.Equal(10, summary.Expense);  // só a despesa deste mês
        Assert.Equal(100, summary.Balance); // 150 - 40 - 10: o saldo soma tudo até o fim do mês
    }
}
