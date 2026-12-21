using Razao.Application.Abstractions;
using Razao.Application.Users;
using Razao.Application.Users.Commands;

namespace Razao.Api.Extensions;

internal static class FirstAccess
{
    /// <summary>
    /// Banco sem nenhum usuário: gera o convite do administrador e escreve o link no log.
    /// Assim o cadastro nunca fica aberto, nem no primeiro acesso: só quem vê o log do servidor entra.
    /// </summary>
    public static async Task InviteAdminIfNoUsersAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var users = scope.ServiceProvider.GetRequiredService<IUserAccounts>();
        if (app.Configuration.GetAdminEmail() is not { Length: > 0 } email || (await users.ListAsync(CancellationToken.None)).Count > 0)
            return;

        var handler = scope.ServiceProvider.GetRequiredService<ICommandHandler<CreateInvitationCommand, InvitationCreatedDto>>();
        var invitation = await handler.Handle(new CreateInvitationCommand(email), CancellationToken.None);
        if (invitation.IsSuccess)
            app.Logger.LogWarning("Primeiro acesso: crie a senha do administrador em {Link}",
                $"{app.Configuration["App:PublicUrl"]?.TrimEnd('/')}/convite#{invitation.Value.Token}");
        else
            app.Logger.LogError("Não foi possível convidar o administrador: {Erro}", invitation.Error!.Description);
    }
}
