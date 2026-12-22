using Razao.Domain.Categories;
using Razao.Domain.Transactions;

namespace Razao.Domain.Tests;

public class TransactionTests
{
    private static readonly Guid AccountId = Guid.NewGuid();
    private static readonly DateOnly Today = new(2026, 12, 7);
    private static readonly Category Food = Category.Create("Alimentação", CategoryKind.Expense, "restaurant", null).Value;
    private static readonly Category Salary = Category.Create("Salário", CategoryKind.Income, "payments", null).Value;

    [Fact]
    public void Create_ValidExpense_Succeeds()
    {
        var result = Transaction.Create(AccountId, Food, TransactionType.Expense, 42.50m, Today, "  Mercado  ");

        Assert.True(result.IsSuccess);
        Assert.Equal(-42.50m, result.Value.SignedAmount);
        Assert.Equal("Mercado", result.Value.Description);
    }

    [Fact]
    public void Create_IncomeWithoutCategory_Succeeds()
    {
        var result = Transaction.Create(AccountId, null, TransactionType.Income, 1000m, Today, "Pix recebido");
        Assert.True(result.IsSuccess);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-10)]
    public void Create_NonPositiveAmount_Fails(decimal amount)
    {
        var result = Transaction.Create(AccountId, Food, TransactionType.Expense, amount, Today, "Mercado");
        Assert.Equal(TransactionErrors.AmountMustBePositive, result.Error);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_BlankDescription_Fails(string description)
    {
        var result = Transaction.Create(AccountId, Food, TransactionType.Expense, 10m, Today, description);
        Assert.Equal(TransactionErrors.DescriptionRequired, result.Error);
    }

    [Theory]
    [InlineData(TransactionType.TransferIn)]
    [InlineData(TransactionType.TransferOut)]
    public void Create_TransferType_Fails(TransactionType type)
    {
        var result = Transaction.Create(AccountId, null, type, 10m, Today, "Transf");
        Assert.Equal(TransactionErrors.InvalidTypeForCreate, result.Error);
    }

    [Fact]
    public void Create_ExpenseWithIncomeCategory_Fails()
    {
        var result = Transaction.Create(AccountId, Salary, TransactionType.Expense, 10m, Today, "Errado");
        Assert.Equal(TransactionErrors.CategoryKindMismatch, result.Error);
    }

    [Fact]
    public void CreateTransfer_PutsNotesOnBothLegs()
    {
        var (outLeg, inLeg) = Transaction.CreateTransfer(AccountId, Guid.NewGuid(), 50m, Today, null, "  Reserva de emergência ").Value;

        Assert.Equal("Reserva de emergência", outLeg.Notes);
        Assert.Equal("Reserva de emergência", inLeg.Notes);
    }

    [Fact]
    public void CreateTransfer_BlankNotes_AreNull()
    {
        var (outLeg, _) = Transaction.CreateTransfer(AccountId, Guid.NewGuid(), 50m, Today, null, "   ").Value;
        Assert.Null(outLeg.Notes);
    }

    [Fact]
    public void CreateTransfer_ProducesBalancedLegs()
    {
        var result = Transaction.CreateTransfer(AccountId, Guid.NewGuid(), 300m, Today, null);

        Assert.True(result.IsSuccess);
        var (outLeg, inLeg) = result.Value;
        Assert.Equal(0m, outLeg.SignedAmount + inLeg.SignedAmount);
        Assert.Equal(outLeg.TransferGroupId, inLeg.TransferGroupId);
    }
}
