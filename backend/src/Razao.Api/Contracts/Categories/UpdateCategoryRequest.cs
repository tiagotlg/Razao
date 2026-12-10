using Razao.Application.Categories.Commands;

namespace Razao.Api.Contracts.Categories;

/// <summary>
/// Corpo (JSON) do PUT /api/categories/{id}.
/// Não tem Id: quem identifica a categoria é a URL. O Id entra só na conversão para o command.
/// </summary>
public sealed record UpdateCategoryRequest(
    string Name,
    string? Icon,
    string? Color)
{
    public UpdateCategoryCommand ToCommand(Guid id) =>
        new(id, Name, Icon, Color);
}
