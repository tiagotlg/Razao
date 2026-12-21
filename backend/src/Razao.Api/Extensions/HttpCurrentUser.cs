using System.Security.Claims;
using Razao.Application.Abstractions;

namespace Razao.Api.Extensions;

/// <summary>Lê o Id do usuário de dentro do token da requisição.</summary>
internal sealed class HttpCurrentUser(IHttpContextAccessor accessor) : ICurrentUser
{
    public string? Id => accessor.HttpContext?.User.FindFirstValue(ClaimTypes.NameIdentifier);
}
