using Razao.Application.Statement;

namespace Razao.Application.Tests.Statement;

public class StatementBuilderTests
{
    private static readonly Guid Nubank = Guid.NewGuid();
    private static readonly Guid Poupanca = Guid.NewGuid();

    private static StatementEntryDto Entry(
        string date, decimal signedAmount, string description = "x",
        Guid? account = null, Guid? transferGroup = null, StatementEntryKind? kind = null) => new(
        Id: Guid.NewGuid(),
        Kind: kind ?? (signedAmount >= 0 ? StatementEntryKind.Income : StatementEntryKind.Expense),
        Date: DateOnly.Parse(date),
        Description: description,
        Amount: Math.Abs(signedAmount),
        SignedAmount: signedAmount,
        AccountId: account ?? Nubank,
        AccountName: account == Poupanca ? "Poupança" : "Nubank",
        CategoryId: null, CategoryName: null, CategoryIcon: null, CategoryColor: null,
        CounterpartAccountId: null, CounterpartAccountName: null, CounterpartDeleted: false,
        TransferGroupId: transferGroup);

    // ---------- BuildDays (TODO do Tiago) ----------

    [Fact]
    public void BuildDays_NoEntries_ReturnsNoDays()
    {
        var days = StatementBuilder.BuildDays(500m, []);
        Assert.Empty(days);
    }

    /// <summary>Os valores reais do print do Banco do Brasil (26/11 → 27/11 → 30/11).</summary>
    [Fact]
    public void BuildDays_BancoDoBrasilScreenshot_MatchesDayBalances()
    {
        IReadOnlyList<StatementEntryDto> entries =
        [
            Entry("2026-11-27", 3969.41m, "Pix - Recebido"),
            Entry("2026-11-27", -27.94m, "Uber"),
            Entry("2026-11-27", -11.98m, "Oxxo Portal"),
            Entry("2026-11-27", -24.49m, "Oxxo Bosmed"),
            Entry("2026-11-27", -16.00m, "Oscarkatsumi"),
            Entry("2026-11-27", -60.00m, "Pix - Enviado"),
            Entry("2026-11-30", -41.55m, "Dr Pastel"),
            Entry("2026-11-30", -8.50m, "Dr Pastel"),
            Entry("2026-11-30", -16.00m, "Japa Dek Bar"),
            Entry("2026-11-30", -14.00m, "Japa Dek Bar"),
            Entry("2026-11-30", -3.00m, "Mr. Fit Cafe"),
        ];

        var days = StatementBuilder.BuildDays(openingBalance: 133.35m, entries);

        Assert.Equal(2, days.Count);
        Assert.Equal(DateOnly.Parse("2026-11-30"), days[0].Date); // mais recente primeiro
        Assert.Equal(3879.30m, days[0].Balance);
        Assert.Equal(DateOnly.Parse("2026-11-27"), days[1].Date);
        Assert.Equal(3962.35m, days[1].Balance);
    }

    [Fact]
    public void BuildDays_KeepsEntriesOfTheDayInOriginalOrder()
    {
        var first = Entry("2026-12-05", 5000m, "Salário");
        var second = Entry("2026-12-05", -300m, "Mercado");
        var third = Entry("2026-12-05", -20m, "Padaria");

        var days = StatementBuilder.BuildDays(0m, [first, second, third]);

        var day = Assert.Single(days);
        Assert.Equal([first, second, third], day.Entries);
    }

    [Fact]
    public void BuildDays_OnlyDaysWithMovementAppear()
    {
        var days = StatementBuilder.BuildDays(0m,
        [
            Entry("2026-12-01", 100m),
            Entry("2026-12-15", -40m),
        ]);

        Assert.Equal([DateOnly.Parse("2026-12-15"), DateOnly.Parse("2026-12-01")], days.Select(d => d.Date));
        Assert.Equal([60m, 100m], days.Select(d => d.Balance));
    }

    [Fact]
    public void BuildDays_NeutralTransferDoesNotChangeBalance()
    {
        var days = StatementBuilder.BuildDays(1000m,
        [
            Entry("2026-12-08", 0m, "Nubank → Poupança", kind: StatementEntryKind.Transfer, transferGroup: Guid.NewGuid()),
        ]);

        Assert.Equal(1000m, Assert.Single(days).Balance);
    }

    [Fact]
    public void BuildDays_BalanceCanGoNegative()
    {
        var days = StatementBuilder.BuildDays(50m, [Entry("2026-12-03", -80m, "Conta de luz")]);
        Assert.Equal(-30m, Assert.Single(days).Balance);
    }

    // ---------- MergeTransfers ----------

    [Fact]
    public void MergeTransfers_BothLegsVisible_BecomeOneNeutralLine()
    {
        var group = Guid.NewGuid();
        var outLeg = Entry("2026-12-08", -100m, "Guardar", Nubank, group, StatementEntryKind.TransferOut);
        var inLeg = Entry("2026-12-08", 100m, "Guardar", Poupanca, group, StatementEntryKind.TransferIn);

        var merged = StatementBuilder.MergeTransfers([inLeg, outLeg]);

        var line = Assert.Single(merged);
        Assert.Equal(StatementEntryKind.Transfer, line.Kind);
        Assert.Equal(0m, line.SignedAmount);
        Assert.Equal(100m, line.Amount);
        Assert.Equal(Nubank, line.AccountId); // origem = perna de saída
    }

    [Fact]
    public void MergeTransfers_OnlyOneLegVisible_KeepsTheLeg()
    {
        var leg = Entry("2026-12-08", -100m, "Guardar", Nubank, Guid.NewGuid(), StatementEntryKind.TransferOut);

        var merged = StatementBuilder.MergeTransfers([leg]);

        Assert.Equal(leg, Assert.Single(merged));
    }

    [Fact]
    public void MergeTransfers_KeepsIncomeAndExpenseUntouched()
    {
        IReadOnlyList<StatementEntryDto> entries = [Entry("2026-12-05", 5000m), Entry("2026-12-06", -300m)];
        Assert.Equal(entries, StatementBuilder.MergeTransfers(entries));
    }
}
