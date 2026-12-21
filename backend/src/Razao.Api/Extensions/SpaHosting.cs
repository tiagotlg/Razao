using Microsoft.AspNetCore.StaticFiles;

namespace Razao.Api.Extensions;

/// <summary>
/// Em produção a própria API entrega o Angular (a pasta wwwroot vem do build do front, no Dockerfile).
/// Um endereço só para tudo: sem CORS e sem proxy. No desenvolvimento a pasta não existe e nada muda.
/// </summary>
public static class SpaHosting
{
    private static readonly StaticFileOptions Options = new()
    {
        OnPrepareResponse = context => context.Context.Response.Headers.CacheControl = CacheControlFor(context.File.Name)
    };

    /// <summary>Arquivos do Angular (main.js, styles.css, favicon...).</summary>
    public static IApplicationBuilder UseSpaFiles(this IApplicationBuilder app) => app.UseStaticFiles(Options);

    /// <summary>
    /// Qualquer endereço que não é da API nem um arquivo (ex.: /extrato, /convite) devolve o index.html,
    /// e o roteador do Angular decide a tela. Endereços /api inexistentes continuam dando 404.
    /// </summary>
    public static void MapSpaFallback(this IEndpointRouteBuilder app)
    {
        app.MapFallback("/api/{**path}", () => Results.NotFound());
        app.MapFallbackToFile("index.html", Options);
    }

    /// <summary>
    /// Por quanto tempo o navegador pode guardar o arquivo sem perguntar de novo ao servidor.
    /// "no-cache" = pode guardar, mas confere a cada uso se mudou.
    /// "public, max-age=31536000, immutable" = guarda por 1 ano sem nem perguntar.
    /// </summary>
    public static string CacheControlFor(string fileName)
    {
        if (Path.GetExtension(fileName).ToLowerInvariant() is ".js" or ".css") return "public, max-age=31536000, immutable";
        return "no-cache";
    }
}
