namespace Razao.Api.Extensions;

/// <summary>
/// Cabeçalhos que pedem ao navegador para se proteger. Valem para todas as respostas (telas e API).
/// O principal é o CSP: o login fica salvo no navegador, e se alguém conseguisse injetar um script na página,
/// ele poderia ler o token. Com o CSP, o navegador só roda scripts que vêm de arquivos deste próprio site.
/// </summary>
public static class SecurityHeaders
{
    public const string ContentSecurityPolicy =
        "default-src 'self'; " +
        "script-src 'self'; " +                 // nada de <script> escrito na página nem vindo de outros sites
        "style-src 'self' 'unsafe-inline'; " +  // o PrimeNG monta o tema com <style> em tempo de execução
        "img-src 'self' data:; " +
        "font-src 'self' data:; " +
        "connect-src 'self'; " +                // o Angular só conversa com a própria API
        "object-src 'none'; " +
        "base-uri 'self'; " +
        "form-action 'self'; " +
        "frame-ancestors 'none'";               // ninguém coloca o Razão dentro de um iframe

    public static IApplicationBuilder UseSecurityHeaders(this IApplicationBuilder app) =>
        app.Use(async (context, next) =>
        {
            context.Response.OnStarting(() =>
            {
                var headers = context.Response.Headers;
                headers.XContentTypeOptions = "nosniff";
                headers["Referrer-Policy"] = "no-referrer";
                headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()";
                headers["Cross-Origin-Opener-Policy"] = "same-origin";

                // O Swagger (só no desenvolvimento) usa scripts escritos na página: fica sem o CSP.
                if (!context.Request.Path.StartsWithSegments("/swagger"))
                    headers.ContentSecurityPolicy = ContentSecurityPolicy;

                return Task.CompletedTask;
            });

            await next(context);
        });
}
