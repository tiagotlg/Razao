using Razao.Application.Dashboard;

namespace Razao.Application.Tests.Dashboard;

public class DashboardBuilderTests
{
    // ---------- FillMonths (evolução de 12 meses) ----------

    [Fact]
    public void FillMonths_NoData_Returns12MonthsWithZero()
    {
        var evolution = DashboardBuilder.FillMonths(new DateOnly(2026, 1, 1), 12, []);

        Assert.Equal(12, evolution.Count);
        Assert.All(evolution, m => Assert.Equal(0m, m.Income + m.Expense + m.Result));
        Assert.Equal((2026, 1), (evolution[0].Year, evolution[0].Month));
        Assert.Equal((2026, 12), (evolution[11].Year, evolution[11].Month));
    }

    [Fact]
    public void FillMonths_CrossesYearBoundary()
    {
        // Março/2026 selecionado → janela de abril/2025 a março/2026
        var evolution = DashboardBuilder.FillMonths(new DateOnly(2025, 4, 1), 12,
        [
            new MonthTotals(2025, 12, 5000m, 800m),
            new MonthTotals(2026, 3, 5200m, 1200m),
        ]);

        Assert.Equal((2025, 4), (evolution[0].Year, evolution[0].Month));
        Assert.Equal((2026, 3), (evolution[11].Year, evolution[11].Month));

        var december = evolution[8];
        Assert.Equal((2025, 12, 5000m, 800m, 4200m), (december.Year, december.Month, december.Income, december.Expense, december.Result));

        var march = evolution[11];
        Assert.Equal(4000m, march.Result);

        Assert.Equal(0m, evolution[9].Income); // janeiro/2026 sem lançamento
    }

    [Fact]
    public void FillMonths_ResultCanBeNegative()
    {
        var evolution = DashboardBuilder.FillMonths(new DateOnly(2026, 12, 1), 1, [new MonthTotals(2026, 12, 1000m, 1500m)]);
        Assert.Equal(-500m, Assert.Single(evolution).Result);
    }

    // ---------- SpendingByCategory (donut) ----------

    [Fact]
    public void SpendingByCategory_SortsByTotalAndComputesPercentages()
    {
        var spending = DashboardBuilder.SpendingByCategory(
        [
            new CategoryTotal(Guid.NewGuid(), "Transporte", "directions_car", "#0ea5e9", 100m),
            new CategoryTotal(Guid.NewGuid(), "Mercado", "shopping_cart", "#84cc16", 300m),
        ]);

        Assert.Equal(["Mercado", "Transporte"], spending.Select(s => s.Name));
        Assert.Equal([75.0m, 25.0m], spending.Select(s => s.Percentage));
    }

    [Fact]
    public void SpendingByCategory_ExpenseWithoutCategory_BecomesSemCategoria()
    {
        var spending = DashboardBuilder.SpendingByCategory([new CategoryTotal(null, null, null, null, 50m)]);

        var slice = Assert.Single(spending);
        Assert.Null(slice.CategoryId);
        Assert.Equal("Sem categoria", slice.Name);
        Assert.Equal(DashboardBuilder.UncategorizedColor, slice.Color);
        Assert.Equal(100m, slice.Percentage);
    }

    [Fact]
    public void SpendingByCategory_RoundsToOneDecimal()
    {
        var spending = DashboardBuilder.SpendingByCategory(
        [
            new CategoryTotal(Guid.NewGuid(), "A", "x", "#000000", 1m),
            new CategoryTotal(Guid.NewGuid(), "B", "x", "#000000", 1m),
            new CategoryTotal(Guid.NewGuid(), "C", "x", "#000000", 1m),
        ]);

        Assert.All(spending, s => Assert.Equal(33.3m, s.Percentage));
    }

    [Fact]
    public void SpendingByCategory_NoExpenses_ReturnsEmpty()
    {
        Assert.Empty(DashboardBuilder.SpendingByCategory([]));
    }
}
