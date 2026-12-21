using Razao.Domain.Categories;
using Razao.Domain.Common;
using Razao.Infrastructure.Persistence;

namespace Razao.Infrastructure.Identity;

/// <summary>
/// Kit inicial de categorias, criado uma vez para cada usuário novo.
/// Depois disso as categorias são dele: pode editar e excluir à vontade, e elas não "ressuscitam".
/// Ícones = nomes do PrimeIcons sem o prefixo "pi-" (https://primeng.org/icons). O front monta a classe "pi pi-{icon}".
/// </summary>
internal static class DefaultCategories
{
    private static readonly (string Name, CategoryKind Kind, string Icon, string Color)[] Defaults =
    [
        // Despesas
        ("Alimentação",       CategoryKind.Expense, "shop",            "#f97316"),
        ("Mercado",           CategoryKind.Expense, "shopping-cart",   "#84cc16"),
        ("Moradia",           CategoryKind.Expense, "home",            "#6366f1"),
        ("Transporte",        CategoryKind.Expense, "car",             "#0ea5e9"),
        ("Saúde",             CategoryKind.Expense, "heart",           "#ef4444"),
        ("Educação",          CategoryKind.Expense, "graduation-cap",  "#8b5cf6"),
        ("Lazer",             CategoryKind.Expense, "ticket",          "#ec4899"),
        ("Compras",           CategoryKind.Expense, "shopping-bag",    "#f59e0b"),
        ("Assinaturas",       CategoryKind.Expense, "sync",            "#14b8a6"),
        ("Contas e serviços", CategoryKind.Expense, "receipt",         "#64748b"),
        ("Impostos e taxas",  CategoryKind.Expense, "building-columns","#78716c"),
        ("Saque",             CategoryKind.Expense, "money-bill",      "#a16207"),
        ("Outras despesas",   CategoryKind.Expense, "ellipsis-h",      "#94a3b8"),

        // Receitas
        ("Salário",           CategoryKind.Income,  "wallet",          "#22c55e"),
        ("Freelance",         CategoryKind.Income,  "briefcase",       "#10b981"),
        ("Rendimentos",       CategoryKind.Income,  "chart-line",      "#06b6d4"),
        ("Reembolso",         CategoryKind.Income,  "undo",            "#a3e635"),
        ("Outras receitas",   CategoryKind.Income,  "plus-circle",     "#4ade80"),
    ];

    /// <summary>Só adiciona ao DbContext; quem chama é que salva, junto com o usuário.</summary>
    public static void AddFor(AppDbContext db, string userId)
    {
        foreach (var d in Defaults)
        {
            var category = Category.Create(d.Name, d.Kind, d.Icon, d.Color, isSystem: true).Value;

            // No cadastro ainda não há ninguém logado, então o dono é informado aqui.
            db.Categories.Add(category).Property(nameof(IOwned.UserId)).CurrentValue = userId;
        }
    }
}
