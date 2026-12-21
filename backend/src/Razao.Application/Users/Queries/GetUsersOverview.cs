using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Common;

namespace Razao.Application.Users.Queries;

public sealed record GetUsersOverviewQuery : IQuery<UsersOverviewDto>;

internal sealed class GetUsersOverviewHandler(IAppDbContext db, IUserAccounts users, TimeProvider clock)
    : IQueryHandler<GetUsersOverviewQuery, UsersOverviewDto>
{
    public async Task<Result<UsersOverviewDto>> Handle(GetUsersOverviewQuery query, CancellationToken cancellationToken)
    {
        var now = clock.GetUtcNow();
        var accounts = await users.ListAsync(cancellationToken);
        var invitations = await db.Invitations.AsNoTracking()
            .Where(i => i.AcceptedAt == null)
            .OrderBy(i => i.Email)
            .Select(i => new InvitationDto(i.Id, i.Email, i.ExpiresAt, i.ExpiresAt <= now))
            .ToListAsync(cancellationToken);

        return new UsersOverviewDto(accounts.Select(u => new UserDto(u.Id, u.Email)).ToList(), invitations);
    }
}
