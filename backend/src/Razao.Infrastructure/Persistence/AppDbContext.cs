using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;
using Razao.Domain.Categories;
using Razao.Domain.Common;
using Razao.Domain.Transactions;
using Razao.Domain.Users;
using Razao.Infrastructure.Identity;

namespace Razao.Infrastructure.Persistence;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options, ICurrentUser currentUser)
    : IdentityDbContext<AppUser>(options), IAppDbContext, IDataProtectionKeyContext
{
    public DbSet<Account> Accounts => Set<Account>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Transaction> Transactions => Set<Transaction>();
    public DbSet<Invitation> Invitations => Set<Invitation>();

    /// <summary>Chaves que assinam os tokens de login. No banco, sobrevivem a cada versão nova do app.</summary>
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();

    /// <summary>
    /// Usado nos filtros de dono. Precisa ser um membro do DbContext: assim o EF lê o valor de novo
    /// a cada consulta, em vez de congelar o primeiro usuário que acessou.
    /// </summary>
    private string? CurrentUserId => currentUser.Id;

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder); // tabelas do Identity
        RenameIdentityTables(builder);
        builder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        ConfigureOwnership<Account>(builder);
        ConfigureOwnership<Category>(builder);
        ConfigureOwnership<Transaction>(builder);
        ApplyOwnerFilters(builder);
    }

    /// <summary>Todo dado do usuário tem a coluna user_id obrigatória, com índice e chave estrangeira para users.</summary>
    private static void ConfigureOwnership<T>(ModelBuilder builder) where T : class, IOwned
    {
        builder.Entity<T>().Property(e => e.UserId).IsRequired();
        builder.Entity<T>().HasIndex(e => e.UserId);
        builder.Entity<T>().HasOne<AppUser>().WithMany().HasForeignKey(e => e.UserId).OnDelete(DeleteBehavior.Restrict);
    }

    /// <summary>
    /// Toda consulta já sai filtrada pelo usuário logado, sem nenhum handler precisar lembrar disso.
    /// Sem ninguém logado, o filtro não encontra nada.
    /// </summary>
    private void ApplyOwnerFilters(ModelBuilder builder)
    {
        builder.Entity<Account>().HasQueryFilter(QueryFilters.Owner, a => a.UserId == CurrentUserId);
        builder.Entity<Category>().HasQueryFilter(QueryFilters.Owner, c => c.UserId == CurrentUserId);
        builder.Entity<Transaction>().HasQueryFilter(QueryFilters.Owner, t => t.UserId == CurrentUserId);
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        SetOwner();
        return base.SaveChanges(acceptAllChangesOnSuccess);
    }

    public override Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        SetOwner();
        return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
    }

    /// <summary>Todo registro novo sem dono passa a ser do usuário logado.</summary>
    private void SetOwner()
    {
        foreach (var entry in ChangeTracker.Entries<IOwned>())
        {
            if (entry.State != EntityState.Added || entry.Entity.UserId is not null)
                continue;

            entry.Property(nameof(IOwned.UserId)).CurrentValue = CurrentUserId
                ?? throw new InvalidOperationException($"{entry.Entity.GetType().Name} sem dono: ninguém está logado.");
        }
    }

    /// <summary>
    /// O Identity define os nomes "AspNetUsers", "AspNetRoles"... explicitamente.
    /// Sobrescrevemos para seguir o padrão snake_case do resto do banco.
    /// </summary>
    private static void RenameIdentityTables(ModelBuilder builder)
    {
        builder.Entity<AppUser>().ToTable("users");
        builder.Entity<IdentityRole>().ToTable("roles");
        builder.Entity<IdentityUserRole<string>>().ToTable("user_roles");
        builder.Entity<IdentityUserClaim<string>>().ToTable("user_claims");
        builder.Entity<IdentityRoleClaim<string>>().ToTable("role_claims");
        builder.Entity<IdentityUserLogin<string>>().ToTable("user_logins");
        builder.Entity<IdentityUserToken<string>>().ToTable("user_tokens");
    }
}
