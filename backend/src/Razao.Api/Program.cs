using Microsoft.EntityFrameworkCore;
using Razao.Application;
using Razao.Infrastructure;
using Razao.Infrastructure.Persistence;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    // Em dev: aplica migrations pendentes e roda o seed ao subir a API.
    await using var scope = app.Services.CreateAsyncScope();
    await scope.ServiceProvider.GetRequiredService<AppDbContext>().Database.MigrateAsync();
}

app.MapGet("/", () => "Razão API");

app.Run();
