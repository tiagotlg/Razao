using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Razao.Application.Abstractions;
using Razao.Infrastructure.Identity;
using Razao.Infrastructure.Persistence;
using Razao.Infrastructure.Persistence.Seed;

namespace Razao.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("Database")
            ?? throw new InvalidOperationException("Connection string 'Database' não configurada.");

        services.AddDbContext<AppDbContext>(options => options
            .UseNpgsql(connectionString)
            .UseSnakeCaseNamingConvention()
            .UseSeeding((context, _) => CategorySeeder.Seed(context))
            .UseAsyncSeeding((context, _, ct) => CategorySeeder.SeedAsync(context, ct)));

        // A Application só conhece a interface; aqui dizemos que ela é o AppDbContext.
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        // Identity com endpoints prontos (/login, /refresh...) e bearer token.
        services.AddIdentityApiEndpoints<AppUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
            })
            .AddEntityFrameworkStores<AppDbContext>();

        return services;
    }
}
