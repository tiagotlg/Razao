using Razao.Application.Users.Commands;

namespace Razao.Api.Contracts.Users;

/// <summary>Corpo (JSON) do POST /api/users/invitations.</summary>
public sealed record CreateInvitationRequest(string Email)
{
    public CreateInvitationCommand ToCommand() => new(Email);
}

/// <summary>Corpo (JSON) do POST /api/auth/accept-invitation. O e-mail vem do convite, não da tela.</summary>
public sealed record AcceptInvitationRequest(string Token, string Password)
{
    public AcceptInvitationCommand ToCommand() => new(Token, Password);
}

/// <summary>Corpo (JSON) do POST /api/auth/reset-password.</summary>
public sealed record ResetPasswordRequest(string Code, string NewPassword)
{
    public ResetPasswordCommand ToCommand() => new(Code, NewPassword);
}
