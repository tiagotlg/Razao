namespace Razao.Application.Dashboard;

/// <summary>Totais de um mês, como vêm do GROUP BY no banco (só meses que tiveram lançamentos).</summary>
internal sealed record MonthTotals(int Year, int Month, decimal Income, decimal Expense);

/// <summary>Total de despesas de uma categoria no mês (CategoryId null = sem categoria).</summary>
internal sealed record CategoryTotal(Guid? CategoryId, string? Name, string? Icon, string? Color, decimal Total);

/// <summary>Lógica pura do dashboard (sem banco), testada em Razao.Application.Tests.</summary>
internal static class DashboardBuilder
{
    public const string UncategorizedName = "Sem categoria";
    public const string UncategorizedIcon = "question-circle";
    public const string UncategorizedColor = "#9ca3af";

    /// <summary>
    /// Completa a janela de <paramref name="months"/> meses a partir de <paramref name="firstMonth"/>:
    /// mês sem lançamento vira zero, para o gráfico não "pular" meses.
    /// </summary>
    public static IReadOnlyList<MonthlyEvolutionDto> FillMonths(DateOnly firstMonth, int months, IReadOnlyList<MonthTotals> totals)
    {
        var evolution = new List<MonthlyEvolutionDto>(months);

        for (var i = 0; i < months; i++)
        {
            var month = firstMonth.AddMonths(i);
            var found = totals.FirstOrDefault(t => t.Year == month.Year && t.Month == month.Month);
            var income = found?.Income ?? 0m;
            var expense = found?.Expense ?? 0m;
            evolution.Add(new MonthlyEvolutionDto(month.Year, month.Month, income, expense, income - expense));
        }

        return evolution;
    }

    /// <summary>Donut: maior gasto primeiro, percentual sobre o total, despesa sem categoria vira "Sem categoria".</summary>
    public static IReadOnlyList<CategorySpendingDto> SpendingByCategory(IReadOnlyList<CategoryTotal> totals)
    {
        var sum = totals.Sum(t => t.Total);
        if (sum == 0)
            return [];

        return totals
            .OrderByDescending(t => t.Total)
            .Select(t => new CategorySpendingDto(
                t.CategoryId,
                t.Name ?? UncategorizedName,
                t.Icon ?? UncategorizedIcon,
                t.Color ?? UncategorizedColor,
                t.Total,
                Math.Round(t.Total / sum * 100, 1, MidpointRounding.AwayFromZero)))
            .ToList();
    }
}
