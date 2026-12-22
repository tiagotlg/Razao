using Razao.Application.Transactions.Commands;
using Razao.Domain.Transactions;

namespace Razao.Application.Tests.Transactions;

public class NotInFutureTests
{
    private static readonly DateOnly Today = new(2026, 12, 10);
    private readonly CreateTransactionValidator _validator = new(new FixedClock(Today));

    private static CreateTransactionCommand Command(DateOnly date) =>
        new(Guid.NewGuid(), Guid.NewGuid(), TransactionType.Expense, 10m, date, "Padaria", null); // com categoria: só a data varia

    [Fact]
    public void Today_IsValid() => Assert.True(_validator.Validate(Command(Today)).IsValid);

    [Fact]
    public void LastMonth_IsValid() => Assert.True(_validator.Validate(Command(Today.AddMonths(-1))).IsValid);

    [Fact]
    public void Tomorrow_IsRejected()
    {
        var result = _validator.Validate(Command(Today.AddDays(1)));

        var error = Assert.Single(result.Errors);
        Assert.Equal("A data não pode ser futura.", error.ErrorMessage);
    }
}
