using Razao.Domain.Accounts;

namespace Razao.Domain.Tests;

public class AccountTests
{
    private static Account NewAccount(bool archived)
    {
        var account = Account.Create("Poupança antiga", AccountType.Savings, "Banco X", 0m, null).Value;
        if (archived) account.Archive();
        return account;
    }

    [Fact]
    public void Delete_ArchivedWithZeroBalance_SoftDeletes()
    {
        var account = NewAccount(archived: true);

        var result = account.Delete(currentBalance: 0m);

        Assert.True(result.IsSuccess);
        Assert.True(account.IsDeleted);
        Assert.NotNull(account.DeletedAt);
    }

    [Fact]
    public void Delete_NotArchived_Fails()
    {
        var account = NewAccount(archived: false);

        var result = account.Delete(currentBalance: 0m);

        Assert.Equal(AccountErrors.MustBeArchivedToDelete, result.Error);
        Assert.False(account.IsDeleted);
    }

    [Theory]
    [InlineData(150)]
    [InlineData(-20.50)] // saldo negativo (cheque especial) também não é zero
    public void Delete_ArchivedWithBalance_Fails(decimal balance)
    {
        var account = NewAccount(archived: true);

        var result = account.Delete(balance);

        Assert.Equal("Account.BalanceNotZero", result.Error?.Code);
        Assert.False(account.IsDeleted);
        Assert.Null(account.DeletedAt);
    }

    [Fact]
    public void Delete_NotArchivedAndWithBalance_ReportsArchiveFirst()
    {
        var account = NewAccount(archived: false);

        var result = account.Delete(currentBalance: 100m);

        Assert.Equal(AccountErrors.MustBeArchivedToDelete, result.Error);
    }
}
