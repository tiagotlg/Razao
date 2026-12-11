namespace Razao.Application.Dashboard;

/// <summary>
/// Dashboard do mês para a seleção do dropdown (AccountId null = "Todos").
/// Hoje só tem a seção bancária; na Fase 4 entra "Investments" ao lado (e o patrimônio total).
/// </summary>
public sealed record DashboardDto(Guid? AccountId, int Year, int Month, BankingSectionDto Banking);

public sealed record BankingSectionDto(
    SummaryDto Summary,
    IReadOnlyList<CategorySpendingDto> SpendingByCategory,
    IReadOnlyList<MonthlyEvolutionDto> MonthlyEvolution);

/// <param name="Balance">Saldo no último dia do mês (mesmo valor do ClosingBalance do extrato).</param>
/// <param name="Income">Receitas do mês (transferências entre contas não entram).</param>
/// <param name="Expense">Despesas do mês (transferências entre contas não entram).</param>
/// <param name="Result">Receitas − despesas.</param>
public sealed record SummaryDto(decimal Balance, decimal Income, decimal Expense, decimal Result);

/// <param name="CategoryId">null = "Sem categoria".</param>
/// <param name="Percentage">Percentual sobre o total de despesas do mês, com 1 casa decimal.</param>
public sealed record CategorySpendingDto(Guid? CategoryId, string Name, string Icon, string Color, decimal Total, decimal Percentage);

public sealed record MonthlyEvolutionDto(int Year, int Month, decimal Income, decimal Expense, decimal Result);
