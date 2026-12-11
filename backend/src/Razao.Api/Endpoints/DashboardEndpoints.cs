using Razao.Api.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Dashboard;
using Razao.Application.Dashboard.Queries;

namespace Razao.Api.Endpoints;

public static class DashboardEndpoints
{
    public static IEndpointRouteBuilder MapDashboardEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/dashboard").WithTags("Dashboard").RequireAuthorization();

        group.MapGet("/", async ([AsParameters] GetDashboardQuery query,
                IQueryHandler<GetDashboardQuery, DashboardDto> handler, CancellationToken ct) =>
                (await handler.Handle(query, ct)).Match(Results.Ok))
            .Produces<DashboardDto>();

        return app;
    }
}
