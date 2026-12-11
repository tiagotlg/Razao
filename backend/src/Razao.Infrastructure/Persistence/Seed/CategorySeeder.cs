using Microsoft.EntityFrameworkCore;
using Razao.Domain.Categories;

namespace Razao.Infrastructure.Persistence.Seed;

/// <summary>
/// Insere as categorias padrão que ainda não existem.
/// Roda via UseSeeding/UseAsyncSeeding sempre que as migrations são aplicadas
/// (dotnet ef database update ou Database.MigrateAsync na inicialização).
/// É idempotente: rodar N vezes dá o mesmo resultado que rodar 1 vez.
/// Ícones = nomes do Material Symbols (https://fonts.google.com/icons).
/// </summary>
internal static class CategorySeeder
{
    private static readonly (string Name, CategoryKind Kind, string Icon, string Color)[] Defaults =
    [
        // Despesas
        ("Alimentação",       CategoryKind.Expense, "restaurant",      "#f97316"),
        ("Mercado",           CategoryKind.Expense, "shopping_cart",   "#84cc16"),
        ("Moradia",           CategoryKind.Expense, "home",            "#6366f1"),
        ("Transporte",        CategoryKind.Expense, "directions_car",  "#0ea5e9"),
        ("Saúde",             CategoryKind.Expense, "favorite",        "#ef4444"),
        ("Educação",          CategoryKind.Expense, "school",          "#8b5cf6"),
        ("Lazer",             CategoryKind.Expense, "sports_esports",  "#ec4899"),
        ("Compras",           CategoryKind.Expense, "shopping_bag",    "#f59e0b"),
        ("Assinaturas",       CategoryKind.Expense, "subscriptions",   "#14b8a6"),
        ("Contas e serviços", CategoryKind.Expense, "receipt_long",    "#64748b"),
        ("Impostos e taxas",  CategoryKind.Expense, "account_balance", "#78716c"),
        ("Saque",             CategoryKind.Expense, "local_atm",       "#a16207"),
        ("Outras despesas",   CategoryKind.Expense, "more_horiz",      "#94a3b8"),

        // Receitas
        ("Salário",           CategoryKind.Income,  "payments",        "#22c55e"),
        ("Freelance",         CategoryKind.Income,  "work",            "#10b981"),
        ("Rendimentos",       CategoryKind.Income,  "trending_up",     "#06b6d4"),
        ("Reembolso",         CategoryKind.Income,  "undo",            "#a3e635"),
        ("Outras receitas",   CategoryKind.Income,  "add_circle",      "#4ade80"),
    ];

    public static async Task SeedAsync(DbContext context, CancellationToken cancellationToken)
    {
        var categories = context.Set<Category>();

        var existing = await categories
            .Where(c => c.IsSystem)
            .Select(c => new { c.Name, c.Kind })
            .ToListAsync(cancellationToken);

        var missing = Defaults
            .Where(d => !existing.Any(e => e.Name == d.Name && e.Kind == d.Kind))
            .Select(d => Category.Create(d.Name, d.Kind, d.Icon, d.Color, isSystem: true).Value)
            .ToList();

        if (missing.Count == 0)
            return;

        categories.AddRange(missing);
        await context.SaveChangesAsync(cancellationToken);
    }

    /// <summary>Versão síncrona exigida pelo UseSeeding (usada pelas ferramentas do EF).</summary>
    public static void Seed(DbContext context) => SeedAsync(context, CancellationToken.None).GetAwaiter().GetResult();
}
