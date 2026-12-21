using FluentValidation;
using Microsoft.EntityFrameworkCore;
using Razao.Application.Abstractions;
using Razao.Domain.Common;
using Razao.Domain.Users;

namespace Razao.Application.Users.Commands;

/// <summary>Devolve o e-mail do convite, para a tela já fazer o login.</summary>
public sealed record AcceptInvitationCommand(string Token, string Password) : ICommand<string>;

internal sealed class AcceptInvitationValidator : AbstractValidator<AcceptInvitationCommand>
{
    public AcceptInvitationValidator()
    {
        RuleFor(x => x.Token).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(128);
    }
}

internal sealed class AcceptInvitationHandler(IAppDbContext db, IUserAccounts users, TimeProvider clock)
    : ICommandHandler<AcceptInvitationCommand, string>
{
    public async Task<Result<string>> Handle(AcceptInvitationCommand command, CancellationToken cancellationToken)
    {
        var hash = InvitationToken.Hash(command.Token);
        var invitation = await db.Invitations.FirstOrDefaultAsync(i => i.TokenHash == hash, cancellationToken);
        if (invitation is null)
            return InvitationErrors.Invalid;

        var accepted = invitation.Accept(clock.GetUtcNow());
        if (accepted.IsFailure)
            return accepted.Error!;

        // O CreateAsync salva o usuário e o convite usado juntos. Se a senha for recusada, nada é salvo
        // e o convite continua valendo.
        var created = await users.CreateAsync(invitation.Email, command.Password);
        if (created.IsFailure)
            return created.Error!;

        return invitation.Email;
    }
}
