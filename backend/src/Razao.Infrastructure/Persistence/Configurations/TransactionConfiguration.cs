using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Razao.Domain.Accounts;
using Razao.Domain.Categories;
using Razao.Domain.Transactions;

namespace Razao.Infrastructure.Persistence.Configurations;

internal sealed class TransactionConfiguration : IEntityTypeConfiguration<Transaction>
{
    public void Configure(EntityTypeBuilder<Transaction> builder)
    {
        builder.HasKey(t => t.Id);
        builder.Property(t => t.Type).HasConversion<string>().HasMaxLength(20);
        builder.Property(t => t.Amount).HasPrecision(18, 2);
        builder.Property(t => t.Description).HasMaxLength(200).IsRequired();
        builder.Property(t => t.Notes).HasMaxLength(1000);
        builder.Property(t => t.ExternalId).HasMaxLength(100);
        builder.Ignore(t => t.SignedAmount); // calculado em memória, não é coluna

        // Chaves estrangeiras sem propriedades de navegação: o domínio continua simples.
        builder.HasOne<Account>().WithMany().HasForeignKey(t => t.AccountId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Category>().WithMany().HasForeignKey(t => t.CategoryId).OnDelete(DeleteBehavior.Restrict);

        builder.HasIndex(t => new { t.AccountId, t.Date });          // extrato por conta/período e dashboard
        builder.HasIndex(t => t.TransferGroupId);                     // achar a outra perna da transferência
        builder.HasIndex(t => new { t.AccountId, t.ExternalId }).IsUnique(); // evita importar o mesmo OFX 2x (NULLs não conflitam no Postgres)
    }
}
