using Microsoft.AspNetCore.DataProtection;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using Razao.Application.Abstractions;
using Razao.Infrastructure.Identity;
using Razao.Infrastructure.Persistence;

namespace Razao.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = new NpgsqlConnectionStringBuilder(configuration.GetConnectionString("Database")
            ?? throw new InvalidOperationException("Connection string 'Database' não configurada."))
        {
            // Não usamos login Kerberos; sem isto o driver tenta carregar a biblioteca e polui o log no Linux.
            GssEncryptionMode = GssEncryptionMode.Disable
        }.ConnectionString;

        services.AddDbContext<AppDbContext>(options => options
            .UseNpgsql(connectionString)
            .UseSnakeCaseNamingConvention());

        // A Application só conhece a interface; aqui dizemos que ela é o AppDbContext.
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        services.AddScoped<IUserAccounts, IdentityUserAccounts>();

        // Sem isto, as chaves dos tokens ficariam dentro do container e sumiriam a cada versão nova,
        // desconectando todo mundo (e invalidando os links de nova senha ainda não usados).
        services.AddDataProtection()
            .SetApplicationName("Razao")
            .PersistKeysToDbContext<AppDbContext>();

        // Identity com endpoints prontos (/login, /refresh...) e bearer token.
        services.AddIdentityApiEndpoints<AppUser>(options =>
            {
                options.User.RequireUniqueEmail = true;
                options.Password.RequiredLength = 8;
            })
            .AddErrorDescriber<PortugueseIdentityErrors>()
            .AddEntityFrameworkStores<AppDbContext>();

        return services;
    }
}
