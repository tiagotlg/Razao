using System.Security.Claims;

namespace Razao.Api.Extensions;

/// <summary>O administrador é quem tem o e-mail da configuração "Admin:Email". Só ele convida e gera links de senha.</summary>
internal static class AdminAccess
{
    public const string Policy = "Admin";

    public static string? GetAdminEmail(this IConfiguration configuration) => configuration["Admin:Email"];

    public static bool IsAdmin(this ClaimsPrincipal user, IConfiguration configuration) =>
        configuration.GetAdminEmail() is { Length: > 0 } admin
        && string.Equals(user.FindFirstValue(ClaimTypes.Email), admin, StringComparison.OrdinalIgnoreCase);
}
