using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Common;
using Razao.Domain.Users;

namespace Razao.Application.Users.Commands;

public sealed record CreateInvitationCommand(string Email) : ICommand<InvitationCreatedDto>;

internal sealed class CreateInvitationValidator : AbstractValidator<CreateInvitationCommand>
{
    public CreateInvitationValidator() => RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(256);
}

internal sealed class CreateInvitationHandler(IAppDbContext db, IUserAccounts users, TimeProvider clock)
    : ICommandHandler<CreateInvitationCommand, InvitationCreatedDto>
{
    public async Task<Result<InvitationCreatedDto>> Handle(CreateInvitationCommand command, CancellationToken cancellationToken)
    {
        if (await users.ExistsAsync(command.Email.Trim()))
            return UserErrors.AlreadyRegistered;

        var token = InvitationToken.Generate();
        var invitation = Invitation.Create(command.Email, InvitationToken.Hash(token), clock.GetUtcNow());

        // Convidar de novo o mesmo e-mail invalida o link anterior.
        var previous = await db.Invitations
            .Where(i => i.Email == invitation.Email && i.AcceptedAt == null)
            .ToListAsync(cancellationToken);
        db.Invitations.RemoveRange(previous);

        db.Invitations.Add(invitation);
        await db.SaveChangesAsync(cancellationToken);
        return new InvitationCreatedDto(invitation.Email, token, invitation.ExpiresAt);
    }
}
