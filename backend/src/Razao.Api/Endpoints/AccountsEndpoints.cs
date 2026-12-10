using Razao.Api.Contracts.Accounts;
using Razao.Api.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Accounts;
using Razao.Application.Accounts.Commands;
using Razao.Application.Accounts.Queries;

namespace Razao.Api.Endpoints;

public static class AccountsEndpoints
{
    public static IEndpointRouteBuilder MapAccountsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/accounts").WithTags("Contas").RequireAuthorization();

        group.MapGet("/", async ([AsParameters] GetAccountsQuery query,
                IQueryHandler<GetAccountsQuery, IReadOnlyList<AccountDto>> handler, CancellationToken ct) =>
                (await handler.Handle(query, ct)).Match(Results.Ok))
            .Produces<IReadOnlyList<AccountDto>>();

        group.MapPost("/", async (CreateAccountRequest request,
                ICommandHandler<CreateAccountCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(id => Results.Created($"/api/accounts/{id}", new { id })));

        group.MapGet("/{id:guid}", async ([AsParameters] GetAccountByIdQuery query,
                IQueryHandler<GetAccountByIdQuery, AccountDto> handler, CancellationToken ct) =>
                (await handler.Handle(query, ct)).Match(Results.Ok))
                .Produces<AccountDto>();

        group.MapPut("/{id:guid}", async (Guid id, UpdateAccountRequest request,
                ICommandHandler<UpdateAccountCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(id), ct)).Match(_ => Results.NoContent()));

        group.MapPost("/{id:guid}/archive", async (Guid id,
                ICommandHandler<SetAccountArchivedCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(new SetAccountArchivedCommand(id, true), ct)).Match(_ => Results.NoContent()));
        
        group.MapPost("/{id:guid}/unarchive", async (Guid id,
                ICommandHandler<SetAccountArchivedCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(new SetAccountArchivedCommand(id, false), ct)).Match(_ => Results.NoContent()));

        group.MapDelete("/{id:guid}", async ([AsParameters] DeleteAccountCommand command,
                ICommandHandler<DeleteAccountCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(command, ct)).Match(_ => Results.NoContent()));

        return app;
    }
}
