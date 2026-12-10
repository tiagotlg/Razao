using Razao.Api.Contracts.Categories;
using Razao.Api.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Categories;
using Razao.Application.Categories.Commands;
using Razao.Application.Categories.Queries;

namespace Razao.Api.Endpoints;

public static class CategoriesEndpoints
{
    public static IEndpointRouteBuilder MapCategoriesEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api/categories").WithTags("Categorias").RequireAuthorization();

        group.MapGet("/", async ([AsParameters] GetCategoriesQuery query,
                IQueryHandler<GetCategoriesQuery, IReadOnlyList<CategoryDto>> handler, CancellationToken ct) =>
                (await handler.Handle(query, ct)).Match(Results.Ok))
                .Produces<IReadOnlyList<CategoryDto>>();

        group.MapPost("/", async (CreateCategoryRequest request,
                ICommandHandler<CreateCategoryCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(), ct)).Match(id => Results.Created($"/api/categories/{id}", new { id })));

        group.MapPut("/{id:guid}", async (Guid id, UpdateCategoryRequest request,
                ICommandHandler<UpdateCategoryCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(request.ToCommand(id), ct)).Match(_ => Results.NoContent()));

        group.MapDelete("/{id:guid}", async ([AsParameters] DeleteCategoryCommand command,
                ICommandHandler<DeleteCategoryCommand, Guid> handler, CancellationToken ct) =>
                (await handler.Handle(command, ct)).Match(_ => Results.NoContent()));

        return app;
    }
}
