using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Domain.Common;
using Razao.Domain.Transactions;

namespace Razao.Application.Dashboard.Queries;

/// <param name="AccountId">null = "Todos" (todas as contas visíveis, arquivadas incluídas).</param>
/// <param name="Year">null = ano atual.</param>
/// <param name="Month">null = mês atual.</param>
public sealed record GetDashboardQuery(Guid? AccountId, int? Year, int? Month) : IQuery<DashboardDto>;

internal sealed class GetDashboardHandler(IAppDbContext db, TimeProvider clock)
    : IQueryHandler<GetDashboardQuery, DashboardDto>
{
    private const int EvolutionMonths = 12;

    public async Task<Result<DashboardDto>> Handle(GetDashboardQuery query, CancellationToken cancellationToken)
    {
        var period = MonthPeriod.Resolve(query.Year, query.Month, clock);
        if (period.IsFailure)
            return period.Error!;
        var (firstDay, lastDay) = (period.Value.FirstDay, period.Value.LastDay);

        var scope = await AccountScope.ResolveAsync(db, query.AccountId, cancellationToken);
        if (scope.IsFailure)
            return scope.Error!;
        var accounts = scope.Value;

        // Base de tudo: só receitas e despesas (regra 1) de contas da seleção.
        // O join com "accounts" é o que tira as contas excluídas (filtro SoftDelete).
        var incomeAndExpenses =
            from t in db.Transactions.AsNoTracking()
            join a in accounts on t.AccountId equals a.Id
            where t.Type == TransactionType.Income || t.Type == TransactionType.Expense
            select t;

        // 1. Cards
        var balance = await AccountBalances.GetBalanceAtAsync(db, accounts, lastDay, cancellationToken);
        var thisMonth = incomeAndExpenses.Where(t => t.Date >= firstDay && t.Date <= lastDay);
        var income = await thisMonth.Where(t => t.Type == TransactionType.Income).SumAsync(t => t.Amount, cancellationToken);
        var expense = await thisMonth.Where(t => t.Type == TransactionType.Expense).SumAsync(t => t.Amount, cancellationToken);

        // 2. Donut: despesas do mês agrupadas por categoria (GROUP BY no banco).
        var byCategory = await thisMonth
            .Where(t => t.Type == TransactionType.Expense)
            .GroupBy(t => t.CategoryId)
            .Select(g => new { CategoryId = g.Key, Total = g.Sum(t => t.Amount) })
            .ToListAsync(cancellationToken);

        var categoryIds = byCategory.Where(c => c.CategoryId is not null).Select(c => c.CategoryId!.Value).ToList();
        var categories = await db.Categories.AsNoTracking()
            .Where(c => categoryIds.Contains(c.Id))
            .ToDictionaryAsync(c => c.Id, cancellationToken);

        var categoryTotals = byCategory.Select(c =>
            {
                var category = c.CategoryId is Guid id ? categories.GetValueOrDefault(id) : null;
                return new CategoryTotal(c.CategoryId, category?.Name, category?.Icon, category?.Color, c.Total);
            })
            .ToList();

        // 3. Evolução: últimos 12 meses terminando no mês selecionado.
        var firstMonth = firstDay.AddMonths(-(EvolutionMonths - 1));
        var window = incomeAndExpenses.Where(t => t.Date >= firstMonth && t.Date <= lastDay);
        var monthTotals = await GetMonthTotalsAsync(window, cancellationToken);

        var banking = new BankingSectionDto(
            new SummaryDto(balance, income, expense, income - expense),
            DashboardBuilder.SpendingByCategory(categoryTotals),
            DashboardBuilder.FillMonths(firstMonth, EvolutionMonths, monthTotals));

        return new DashboardDto(query.AccountId, period.Value.Year, period.Value.Month, banking);
    }

    /// <summary>
    /// Agrupa a janela por ano + mês e soma receitas e despesas de cada mês.
    /// Roda no Postgres (vira GROUP BY); só voltam os meses que tiveram lançamento,
    /// o DashboardBuilder.FillMonths completa os vazios depois.
    /// </summary>
    /// <param name="window">Já filtrada: contas da seleção, só receitas/despesas, 12 meses.</param>
    private static async Task<IReadOnlyList<MonthTotals>> GetMonthTotalsAsync(
        IQueryable<Transaction> window, CancellationToken cancellationToken)
    {
        return await window
            .GroupBy(t => new { t.Date.Year, t.Date.Month })
            .Select(g => new MonthTotals(
                g.Key.Year,
                g.Key.Month,
                g.Sum(t => t.Type == TransactionType.Income ? t.Amount : 0),
                g.Sum(t => t.Type == TransactionType.Expense ? t.Amount : 0)
            ))
            .ToListAsync(cancellationToken);
    }
}
