using Razao.Domain.Categories;

namespace Razao.Application.Categories;

public sealed record CategoryDto(Guid Id, string Name, CategoryKind Kind, string Icon, string Color, bool IsSystem, bool IsInUse);
