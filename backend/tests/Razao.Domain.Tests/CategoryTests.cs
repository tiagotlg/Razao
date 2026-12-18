using Razao.Domain.Categories;

namespace Razao.Domain.Tests;

public class CategoryTests
{
    private static Category NewCategory() =>
        Category.Create("Mercado", CategoryKind.Expense, "shopping-cart", "#84cc16").Value;

    [Fact]
    public void Update_NotInUse_CanRename()
    {
        var category = NewCategory();

        var result = category.Update("Supermercado", null, null, isInUse: false);

        Assert.True(result.IsSuccess);
        Assert.Equal("Supermercado", category.Name);
    }

    [Fact]
    public void Update_InUse_CannotRename()
    {
        var category = NewCategory();

        var result = category.Update("Lazer", null, null, isInUse: true);

        Assert.True(result.IsFailure);
        Assert.Equal(CategoryErrors.NameLockedInUse, result.Error);
        Assert.Equal("Mercado", category.Name);
    }

    [Fact]
    public void Update_InUse_FailedRename_DoesNotChangeIconOrColor()
    {
        var category = NewCategory();

        category.Update("Lazer", "ticket", "#ec4899", isInUse: true);

        Assert.Equal("shopping-cart", category.Icon);
        Assert.Equal("#84cc16", category.Color);
    }

    [Fact]
    public void Update_InUse_SameName_CanChangeIconAndColor()
    {
        var category = NewCategory();

        var result = category.Update("Mercado", "shop", "#22c55e", isInUse: true);

        Assert.True(result.IsSuccess);
        Assert.Equal("shop", category.Icon);
        Assert.Equal("#22c55e", category.Color);
    }

    [Fact]
    public void Update_InUse_SameNameWithSpaces_IsNotARename()
    {
        var category = NewCategory();

        var result = category.Update("  Mercado  ", null, "#22c55e", isInUse: true);

        Assert.True(result.IsSuccess);
        Assert.Equal("Mercado", category.Name);
    }

    [Fact]
    public void Update_EmptyName_FailsWithNameRequired()
    {
        var category = NewCategory();

        var result = category.Update("  ", null, null, isInUse: true);

        Assert.Equal(CategoryErrors.NameRequired, result.Error);
    }
}
