using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Razao.Application.Abstractions;
using Razao.Domain.Accounts;

namespace Razao.Infrastructure.Persistence.Configurations;

internal sealed class AccountConfiguration : IEntityTypeConfiguration<Account>
{
    public void Configure(EntityTypeBuilder<Account> builder)
    {
        builder.HasKey(a => a.Id);
        builder.Property(a => a.Name).HasMaxLength(100).IsRequired();
        builder.Property(a => a.Type).HasConversion<string>().HasMaxLength(20);
        builder.Property(a => a.Institution).HasMaxLength(100);
        builder.Property(a => a.Currency).HasMaxLength(3).IsRequired();
        builder.Property(a => a.InitialBalance).HasPrecision(18, 2);
        builder.Property(a => a.Color).HasMaxLength(7).IsRequired();

        // Toda query em Accounts ignora contas excluídas, a menos que peça explicitamente:
        // db.Accounts.IgnoreQueryFilters([QueryFilters.SoftDelete])
        builder.HasQueryFilter(QueryFilters.SoftDelete, a => !a.IsDeleted);
    }
}
