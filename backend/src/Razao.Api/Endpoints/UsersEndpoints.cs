using System.Security.Claims;
using Razao.Api.Contracts.Users;
using Razao.Api.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Users;
using Razao.Application.Users.Commands;
using Razao.Application.Users.Queries;

namespace Razao.Api.Endpoints;

public static class UsersEndpoints
{
    public static IEndpointRouteBuilder MapUsersEndpoints(this IEndpointRouteBuilder app)
    {
        MapAdmin(app.MapGroup("/api/users").WithTags("Usuários").RequireAuthorization(AdminAccess.Policy));
        MapPublic(app.MapGroup("/api/auth").WithTags("Auth"));
        return app;
    }

    /// <summary>Só o administrador.</summary>
    private static void MapAdmin(RouteGroupBuilder group)
    {
        group.MapGet("/", async (IQueryHandler<GetUsersOverviewQuery, UsersOverviewDto> handler, CancellationToken ct) =>
                (await handler.Handle(new GetUsersOverviewQuery(), ct)).Match(Results.Ok))
                .Produces<UsersOverviewDto>();

        group.MapPost("/invitations", async (CreateInvitationRequest request,
                ICommandHandler<CreateInvitationCommand, InvitationCreatedDto> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(Results.Ok))
                .Produces<InvitationCreatedDto>();

        group.MapDelete("/invitations/{id:guid}", async ([AsParameters] RevokeInvitationCommand command,
                ICommandHandler<RevokeInvitationCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(command, ct)).Match(_ => Results.NoContent()));

        group.MapPost("/{userId}/password-reset", async ([AsParameters] CreatePasswordResetCodeCommand command,
                ICommandHandler<CreatePasswordResetCodeCommand, PasswordResetCodeDto> handler, CancellationToken ct) =>
                (await handler.Handle(command, ct)).Match(Results.Ok))
                .Produces<PasswordResetCodeDto>();
    }

    /// <summary>Quem abre o link ainda não tem login: a prova de quem é a pessoa é o código secreto.</summary>
    private static void MapPublic(RouteGroupBuilder group)
    {
        group.MapPost("/accept-invitation", async (AcceptInvitationRequest request,
                ICommandHandler<AcceptInvitationCommand, string> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(email => Results.Ok(new { email })))
                .RequireRateLimiting(AuthRateLimit.Policy);

        group.MapPost("/reset-password", async (ResetPasswordRequest request,
                ICommandHandler<ResetPasswordCommand, bool> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(_ => Results.NoContent()))
                .RequireRateLimiting(AuthRateLimit.Policy);

        group.MapGet("/me", (ClaimsPrincipal user, IConfiguration configuration) =>
                Results.Ok(new MeResponse(user.FindFirstValue(ClaimTypes.Email)!, user.IsAdmin(configuration))))
                .Produces<MeResponse>()
                .RequireAuthorization();
    }

    public sealed record MeResponse(string Email, bool IsAdmin);
}
