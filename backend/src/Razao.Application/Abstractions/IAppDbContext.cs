using Microsoft.EntityFrameworkCore;
using Razao.Domain.Accounts;
using Razao.Domain.Categories;
using Razao.Domain.Transactions;
using Razao.Domain.Users;

namespace Razao.Application.Abstractions;

/// <summary>
/// Visão do banco que a camada Application enxerga.
/// A implementação real (AppDbContext + PostgreSQL) fica na Infrastructure.
/// </summary>
public interface IAppDbContext
{
    DbSet<Account> Accounts { get; }
    DbSet<Category> Categories { get; }
    DbSet<Transaction> Transactions { get; }
    DbSet<Invitation> Invitations { get; }

    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);
}
