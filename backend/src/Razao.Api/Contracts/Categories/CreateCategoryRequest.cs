using Razao.Application.Categories.Commands;
using Razao.Domain.Categories;

namespace Razao.Api.Contracts.Categories;

/// <summary>Corpo (JSON) do POST /api/Categories.</summary>
public sealed record CreateCategoryRequest(
    string Name, 
    CategoryKind Kind, 
    string? Icon, 
    string? Color)
{
    public CreateCategoryCommand ToCommand() =>
        new(Name, Kind, Icon, Color);
}
