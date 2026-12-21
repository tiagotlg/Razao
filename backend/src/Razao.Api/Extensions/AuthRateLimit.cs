using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;

namespace Razao.Api.Extensions;

/// <summary>
/// Limite de tentativas nas rotas de login e dos links (convite e nova senha), por endereço IP.
/// Atrapalha quem tenta adivinhar senhas ou códigos em massa. O Identity ainda bloqueia a conta
/// por alguns minutos depois de 5 senhas erradas seguidas.
/// </summary>
internal static class AuthRateLimit
{
    public const string Policy = "auth";

    public static IServiceCollection AddAuthRateLimit(this IServiceCollection services, IConfiguration configuration)
    {
        var perMinute = configuration.GetValue("RateLimits:AuthPerMinute", 10);

        return services.AddRateLimiter(options =>
        {
            options.AddPolicy(Policy, context => RateLimitPartition.GetFixedWindowLimiter(
                context.Connection.RemoteIpAddress?.ToString() ?? "desconhecido",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = perMinute, Window = TimeSpan.FromMinutes(1) }));

            options.OnRejected = async (context, ct) =>
            {
                context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
                await context.HttpContext.Response.WriteAsJsonAsync(new
                {
                    status = 429,
                    title = "TooManyRequests",
                    detail = "Muitas tentativas. Espere um minuto e tente de novo."
                }, ct);
            };
        });
    }
}
