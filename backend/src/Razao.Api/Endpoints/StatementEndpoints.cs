using Razao.Api.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Statement;
using Razao.Application.Statement.Queries;

namespace Razao.Api.Endpoints;

public static class StatementEndpoints
{
    public static IEndpointRouteBuilder MapStatementEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/statement").WithTags("Extrato").RequireAuthorization();

        group.MapGet("/", async ([AsParameters] GetStatementQuery query,
                IQueryHandler<GetStatementQuery, StatementDto> handler, CancellationToken ct) =>
                (await handler.Handle(query, ct)).Match(Results.Ok))
            .Produces<StatementDto>();

        return app;
    }
}
