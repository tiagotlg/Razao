using Razao.Domain.Common;

namespace Razao.Domain.Categories;

public sealed class Category : Entity
{
    private Category() { } // EF Core

    public string Name { get; private set; } = null!;
    public CategoryKind Kind { get; private set; }
    public string Icon { get; private set; } = "label";   // nome do Material Icon
    public string Color { get; private set; } = "#94a3b8";
    public bool IsSystem { get; private set; }

    public static Result<Category> Create(string name, CategoryKind kind, string? icon, string? color, bool isSystem = false)
    {
        if (string.IsNullOrWhiteSpace(name))
            return CategoryErrors.NameRequired;

        return new Category
        {
            Name = name.Trim(),
            Kind = kind,
            Icon = string.IsNullOrWhiteSpace(icon) ? "label" : icon,
            Color = string.IsNullOrWhiteSpace(color) ? "#94a3b8" : color,
            IsSystem = isSystem
        };
    }

    /// <summary>Usado pelo seed para gerar Ids determinísticos.</summary>
    public static Category Seed(Guid id, string name, CategoryKind kind, string icon, string color) =>
        new() { Id = id, Name = name, Kind = kind, Icon = icon, Color = color, IsSystem = true };

    public Result Update(string name, string? icon, string? color)
    {
        if (string.IsNullOrWhiteSpace(name))
            return CategoryErrors.NameRequired;

        Name = name.Trim();
        if (!string.IsNullOrWhiteSpace(icon)) Icon = icon;
        if (!string.IsNullOrWhiteSpace(color)) Color = color;
        return Result.Success();
    }
}

public static class CategoryErrors
{
    public static readonly Error NameRequired = Error.Validation("Category.NameRequired", "O nome da categoria é obrigatório.");
    public static readonly Error SystemCategoryLocked = Error.Conflict("Category.SystemLocked", "Categorias padrão não podem ser excluídas.");
    public static readonly Error InUse = Error.Conflict("Category.InUse", "Categoria possui transações vinculadas.");
    public static Error NotFound(Guid id) => Error.NotFound("Category.NotFound", $"Categoria '{id}' não encontrada.");
}
