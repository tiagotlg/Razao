using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Razao.Api.Endpoints;
using Razao.Api.Extensions;
using Razao.Application;
using Razao.Infrastructure;
using Razao.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

builder.Services.AddAuthorization();
builder.Services.AddProblemDetails();
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
    options.CreateSchemaReferenceId = FeatureSchemaNames.Create; // Accounts.AccountDto, Categories.CategoryDto...
});

// Enums trafegam como texto no JSON: "Expense" em vez de 1
builder.Services.ConfigureHttpJsonOptions(options =>
    options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

const string FrontendCors = "frontend";
builder.Services.AddCors(options => options.AddPolicy(FrontendCors, policy => policy
    .WithOrigins(builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [])
    .AllowAnyHeader()
    .AllowAnyMethod()));

var app = builder.Build();

app.UseExceptionHandler();
app.UseCors(FrontendCors);
app.UseDisabledEndpoints();   // rotas do Identity fora da allowlist -> 404
app.UseAuthentication();
app.UseAuthorization();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();                 // /openapi/v1.json (gerado pelo ASP.NET)
    app.UseSwaggerUI(options =>       // /swagger (interface que lê o JSON acima)
    {
        options.SwaggerEndpoint("/openapi/v1.json", "Razão API");
        options.DocumentTitle = "Razão API";
    });

    // Em dev: aplica migrations pendentes e roda o seed ao subir a API.
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

app.MapAuthEndpoints();
app.MapAccountsEndpoints();
app.MapCategoriesEndpoints();
app.MapTransactionsEndpoints();
app.MapStatementEndpoints();
app.MapDashboardEndpoints();

app.Run();

public partial class Program; // permite WebApplicationFactory<Program> nos testes de integração
