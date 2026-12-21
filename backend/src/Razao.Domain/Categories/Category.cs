using Razao.Domain.Common;

namespace Razao.Domain.Categories;

public sealed class Category : Entity, IOwned
{
    private Category() { } // EF Core

    /// <summary>Dono do registro. Preenchido pelo AppDbContext ao salvar.</summary>
    public string UserId { get; private set; } = null!;

    public string Name { get; private set; } = null!;
    public CategoryKind Kind { get; private set; }
    public string Icon { get; private set; } = "tag";   // nome do PrimeIcons sem o "pi-" (ex.: "shopping-cart")
    public string Color { get; private set; } = "#94a3b8";
    /// <summary>Veio no kit inicial do app (seed). Só informativo: pode ser editada e excluída como as outras.</summary>
    public bool IsSystem { get; private set; }

    public static Result<Category> Create(string name, CategoryKind kind, string? icon, string? color, bool isSystem = false)
    {
        if (string.IsNullOrWhiteSpace(name))
            return CategoryErrors.NameRequired;

        return new Category
        {
            Name = name.Trim(),
            Kind = kind,
            Icon = string.IsNullOrWhiteSpace(icon) ? "tag" : icon,
            Color = string.IsNullOrWhiteSpace(color) ? "#94a3b8" : color,
            IsSystem = isSystem
        };
    }

    /// <param name="isInUse">true se algum lançamento usa esta categoria (o handler consulta o banco).</param>
    public Result Update(string name, string? icon, string? color, bool isInUse)
    {
        if (string.IsNullOrWhiteSpace(name)) return CategoryErrors.NameRequired;
        if(isInUse && Name != name.Trim()) return CategoryErrors.NameLockedInUse;
        
        Name = name.Trim();
        if (!string.IsNullOrWhiteSpace(icon)) Icon = icon;
        if (!string.IsNullOrWhiteSpace(color)) Color = color;
        return Result.Success();
    }
}

public static class CategoryErrors
{
    public static readonly Error NameRequired = Error.Validation("Category.NameRequired", "O nome da categoria é obrigatório.");
    public static readonly Error NameLockedInUse = Error.Conflict("Category.NameLocked", "O nome não pode ser alterado porque a categoria já tem lançamentos.");
    public static readonly Error InUse = Error.Conflict("Category.InUse", "Categoria possui transações vinculadas.");
    public static Error NotFound(Guid id) => Error.NotFound("Category.NotFound", $"Categoria '{id}' não encontrada.");
}
