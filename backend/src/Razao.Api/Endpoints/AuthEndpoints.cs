using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Razao.Infrastructure.Identity;

namespace Razao.Api.Endpoints;

public static class AuthEndpoints
{
    /// <summary>
    /// O MapIdentityApi registra ~10 endpoints de uma vez, sem opção de escolher.
    /// Só estes ficam ativos; o resto (confirmEmail, forgotPassword, 2fa...) responde 404
    /// e some do Swagger. Para reativar um, basta incluir o final da rota aqui.
    /// </summary>
    private static readonly string[] EnabledRoutes = ["/register", "/login", "/refresh", "/manage/info"];

    public static IEndpointRouteBuilder MapAuthEndpoints(this IEndpointRouteBuilder app)
    {
        var identity = app.MapGroup("/api/auth")
            .WithTags("Auth")
            .MapIdentityApi<AppUser>();

        // Marca as rotas desativadas: some do Swagger e o middleware abaixo responde 404.
        identity.Add(endpoint =>
        {
            if (endpoint is RouteEndpointBuilder route && !IsEnabled(route.RoutePattern.RawText))
            {
                endpoint.Metadata.Add(new ExcludeFromDescriptionAttribute());
                endpoint.Metadata.Add(DisabledEndpoint.Instance);
            }
        });

        identity.AddEndpointFilter(BlockRegistrationAfterFirstUser);

        return app;
    }

    /// <summary>
    /// Responde 404 para endpoints marcados como desativados. Precisa ser um middleware (e não um
    /// endpoint filter) porque filtros rodam DEPOIS da leitura do body — um JSON inválido quebraria antes.
    /// Registrar antes de UseAuthentication, para não vazar nem um 401 dessas rotas.
    /// </summary>
    public static IApplicationBuilder UseDisabledEndpoints(this IApplicationBuilder app) =>
        app.Use(async (context, next) =>
        {
            if (context.GetEndpoint()?.Metadata.GetMetadata<DisabledEndpoint>() is not null)
            {
                context.Response.StatusCode = StatusCodes.Status404NotFound;
                return;
            }

            await next(context);
        });

    private static bool IsEnabled(string? path) =>
        path is not null && EnabledRoutes.Any(route => path.EndsWith(route, StringComparison.OrdinalIgnoreCase));

    private sealed class DisabledEndpoint
    {
        public static readonly DisabledEndpoint Instance = new();
    }

    /// <summary>App de um usuário só: depois que a sua conta existe, ninguém mais pode se registrar.</summary>
    private static async ValueTask<object?> BlockRegistrationAfterFirstUser(
        EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var http = context.HttpContext;
        if (http.Request.Path.Value?.EndsWith("/register", StringComparison.OrdinalIgnoreCase) == true)
        {
            var users = http.RequestServices.GetRequiredService<UserManager<AppUser>>();
            if (await users.Users.AnyAsync(http.RequestAborted))
                return Results.Problem(
                    statusCode: StatusCodes.Status403Forbidden,
                    title: "Forbidden",
                    detail: "Registro desabilitado: este app já possui um usuário.");
        }

        return await next(context);
    }
}
