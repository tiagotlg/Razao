using System.Text.Json.Serialization.Metadata;
using Microsoft.AspNetCore.OpenApi;
using Microsoft.OpenApi;

namespace Razao.Api.Extensions;

/// <summary>Declara o esquema "Bearer" no documento OpenAPI para o Swagger UI mostrar o botão "Authorize".</summary>
internal sealed class BearerSecuritySchemeTransformer : IOpenApiDocumentTransformer
{
    public Task TransformAsync(OpenApiDocument document, OpenApiDocumentTransformerContext context, CancellationToken cancellationToken)
    {
        document.Components ??= new OpenApiComponents();
        document.Components.SecuritySchemes ??= new Dictionary<string, IOpenApiSecurityScheme>();
        document.Components.SecuritySchemes["Bearer"] = new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            In = ParameterLocation.Header,
            Description = "Cole o accessToken retornado por POST /api/auth/login"
        };

        document.Security ??= [];
        document.Security.Add(new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document)] = []
        });

        return Task.CompletedTask;
    }
}

/// <summary>
/// Nomeia os schemas com a feature na frente (Accounts.AccountDto, Transactions.CreateTransferRequest...)
/// para que, em ordem alfabética, fiquem agrupados na seção "Schemas" do Swagger.
/// A feature é descoberta pelo namespace da classe — classes novas são agrupadas sozinhas.
/// </summary>
internal static class FeatureSchemaNames
{
    private static readonly string[] Features = ["Accounts", "Categories", "Transactions", "Statement", "Dashboard"];

    public static string? Create(JsonTypeInfo typeInfo)
    {
        var name = OpenApiOptions.CreateDefaultSchemaReferenceId(typeInfo);
        if (name is null)
            return null; // tipos simples (string, int, listas) continuam sem schema próprio

        var feature = FeatureOf(typeInfo.Type);
        return feature is null ? name : $"{feature}.{name}";
    }

    private static string? FeatureOf(Type type)
    {
        if (type.Namespace?.StartsWith("Microsoft.AspNetCore.Identity") == true
            || type.Namespace?.StartsWith("Microsoft.AspNetCore.Authentication") == true)
            return "Auth"; // LoginRequest, AccessTokenResponse...

        if (typeof(Microsoft.AspNetCore.Mvc.ProblemDetails).IsAssignableFrom(type))
            return "Common"; // formato padrão de erro (ProblemDetails)

        var segments = type.Namespace?.Split('.') ?? [];
        var feature = Features.FirstOrDefault(f => segments.Contains(f));
        if (feature is not null)
            return feature;

        // Genéricos herdam a feature do tipo de dentro: PagedResult<TransactionDto> -> Transactions
        return type.IsGenericType
            ? type.GetGenericArguments().Select(FeatureOf).FirstOrDefault(f => f is not null)
            : null;
    }
}
