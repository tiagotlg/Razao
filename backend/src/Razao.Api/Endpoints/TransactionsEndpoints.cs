using Razao.Api.Contracts.Transactions;
using Razao.Api.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Common;
using Razao.Application.Transactions;
using Razao.Application.Transactions.Commands;
using Razao.Application.Transactions.Queries;

namespace Razao.Api.Endpoints;

public static class TransactionsEndpoints
{
    public static IEndpointRouteBuilder MapTransactionsEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/transactions").WithTags("Transações").RequireAuthorization();

        group.MapGet("/", async ([AsParameters] GetTransactionsQuery query,
                IQueryHandler<GetTransactionsQuery, PagedResult<TransactionDto>> handler, CancellationToken ct) =>
                (await handler.Handle(query, ct)).Match(Results.Ok))
                .Produces<PagedResult<TransactionDto>>();

        group.MapPost("/", async (CreateTransactionRequest request,
                ICommandHandler<CreateTransactionCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(id => Results.Created($"/api/transactions/{id}", new { id })));

        group.MapPost("/transfers", async (CreateTransferRequest request,
                ICommandHandler<CreateTransferCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(groupId => Results.Ok(new { transferGroupId = groupId })));

        group.MapPut("/{id:guid}", async (Guid id, UpdateTransactionRequest request,
                ICommandHandler<UpdateTransactionCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(id), ct)).Match(_ => Results.NoContent()));

        group.MapDelete("/{id:guid}", async ([AsParameters] DeleteTransactionCommand command,
                ICommandHandler<DeleteTransactionCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(command, ct)).Match(_ => Results.NoContent()));

        return app;
    }
}
