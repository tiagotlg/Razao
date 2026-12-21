using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Common;
using Razao.Domain.Users;

namespace Razao.Application.Users.Commands;

public sealed record RevokeInvitationCommand(Guid Id) : ICommand<Guid>;

internal sealed class RevokeInvitationHandler(IAppDbContext db) : ICommandHandler<RevokeInvitationCommand, Guid>
{
    public async Task<Result<Guid>> Handle(RevokeInvitationCommand command, CancellationToken cancellationToken)
    {
        var invitation = await db.Invitations
            .FirstOrDefaultAsync(i => i.Id == command.Id && i.AcceptedAt == null, cancellationToken);
        if (invitation is null)
            return InvitationErrors.NotFound(command.Id);

        db.Invitations.Remove(invitation);
        await db.SaveChangesAsync(cancellationToken);
        return command.Id;
    }
}
