using System.Text.Json.Serialization;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Razao.Api.Endpoints;
using Razao.Api.Extensions;
using Razao.Application;
using Razao.Application.Abstractions;
using Razao.Infrastructure;
using Razao.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

// Serviços como o Railway dizem em qual porta o app deve escutar pela variável PORT.
if (Environment.GetEnvironmentVariable("PORT") is { Length: > 0 } port)
    builder.WebHost.UseUrls($"http://0.0.0.0:{port}");

// Em produção há um proxy na frente (ele cuida do HTTPS). Estes cabeçalhos trazem o IP real de quem acessa,
// usado no limite de tentativas. Sem isso, todo mundo pareceria vir do mesmo IP: o do proxy.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear(); // o proxy do Railway não tem IP fixo
    options.KnownProxies.Clear();
});

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddHttpContextAccessor();
builder.Services.AddScoped<ICurrentUser, HttpCurrentUser>();

builder.Services.AddAuthorization(options => options.AddPolicy(AdminAccess.Policy, policy => policy
    .RequireAuthenticatedUser()
    .RequireAssertion(context => context.User.IsAdmin(builder.Configuration))));
builder.Services.AddProblemDetails();
builder.Services.AddAuthRateLimit(builder.Configuration);
builder.Services.AddHealthChecks();
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
    options.CreateSchemaReferenceId = FeatureSchemaNames.Create; // Accounts.AccountDto, Categories.CategoryDto...
});

// Enums trafegam como texto no JSON: "Expense" em vez de 1
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

// Só no desenvolvimento (o Angular roda em outra porta). Em produção a API entrega as telas: mesmo endereço, sem CORS.
const string FrontendCors = "frontend";
builder.Services.AddCors(options => options.AddPolicy(FrontendCors, policy => policy
    .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();

app.UseForwardedHeaders();
if (!app.Environment.IsDevelopment())
    app.UseHsts(); // "use sempre HTTPS neste site" (só é enviado em respostas HTTPS)
app.UseSecurityHeaders();
app.UseExceptionHandler();
app.UseSpaFiles();
app.UseCors(FrontendCors);
app.UseDisabledEndpoints();   // rotas do Identity fora da allowlist -> 404
app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                 // /openapi/v1.json (gerado pelo ASP.NET)
    app.UseSwaggerUI(options =>       // /swagger (interface que lê o JSON acima)
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Razão API");
        options.DocumentTitle = "Razão API";
    });
}

// Aplica as migrations pendentes ao subir (no seu PC e em produção).
await using (var scope = app.Services.CreateAsyncScope())
{
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

await app.InviteAdminIfNoUsersAsync();

app.MapAuthEndpoints();
app.MapUsersEndpoints();
app.MapAccountsEndpoints();
app.MapCategoriesEndpoints();
app.MapTransactionsEndpoints();
app.MapStatementEndpoints();
app.MapDashboardEndpoints();
app.MapHealthChecks("/health"); // o Railway usa para saber se o app subiu
app.MapSpaFallback();

app.Run();

public partial class Program; // permite WebApplicationFactory<Program> nos testes de integração
