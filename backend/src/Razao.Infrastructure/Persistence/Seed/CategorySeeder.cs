using Microsoft.EntityFrameworkCore;
using Razao.Domain.Categories;

namespace Razao.Infrastructure.Persistence.Seed;

/// <summary>
/// Kit inicial de categorias: inserido só quando o banco ainda não tem nenhuma categoria.
/// Roda via UseSeeding/UseAsyncSeeding sempre que as migrations são aplicadas
/// (dotnet ef database update ou Database.MigrateAsync na inicialização).
/// Depois da primeira vez não faz nada: editar ou excluir uma categoria padrão não a "ressuscita".
/// Ícones = nomes do PrimeIcons sem o prefixo "pi-" (https://primeng.org/icons). O front monta a classe "pi pi-{icon}".
/// </summary>
internal static class CategorySeeder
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

    public static async Task SeedAsync(DbContext context, CancellationToken cancellationToken)
    {
        var categories = context.Set<Category>();

        // Só na primeira vez: depois disso as categorias são do usuário (pode editar e excluir à vontade).
        if (await categories.AnyAsync(cancellationToken))
            return;

        categories.AddRange(Defaults.Select(d => Category.Create(d.Name, d.Kind, d.Icon, d.Color, isSystem: true).Value));
        await context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Versão síncrona exigida pelo UseSeeding (usada pelas ferramentas do EF).</summary>
    public static void Seed(DbContext context) => SeedAsync(context, CancellationToken.None).GetAwaiter().GetResult();
}
