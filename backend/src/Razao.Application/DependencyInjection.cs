using FluentValidation;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Razao.Application.Abstractions;
using Razao.Application.Behaviors;

namespace Razao.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        var assembly = typeof(DependencyInjection).Assembly;

        // Relógio do sistema; nos testes é trocado por um relógio fixo.
        services.TryAddSingleton(TimeProvider.System);
        services.AddValidatorsFromAssembly(assembly, includeInternalTypes: true);

        // Procura todas as classes concretas que implementam ICommandHandler<,> ou IQueryHandler<,>
        // e registra no DI automaticamente — não é preciso registrar handler por handler.
        var handlerTypes = assembly.GetTypes()
            .Where(t => t is { IsClass: true, IsAbstract: false, IsGenericTypeDefinition: false });

        foreach (var type in handlerTypes)
        {
            foreach (var contract in type.GetInterfaces().Where(i => i.IsGenericType))
            {
                var definition = contract.GetGenericTypeDefinition();

                if (definition == typeof(IQueryHandler<,>))
                {
                    services.AddScoped(contract, type);
                }
                else if (definition == typeof(ICommandHandler<,>))
                {
                    // Registra o handler real e expõe o contrato já "embrulhado" no decorator de validação.
                    services.AddScoped(type);
                    var decorator = typeof(ValidationCommandHandlerDecorator<,>)
                        .MakeGenericType(contract.GetGenericArguments());
                    services.AddScoped(contract, sp =>
                        ActivatorUtilities.CreateInstance(sp, decorator, sp.GetRequiredService(type)));
                }
            }
        }

        return services;
    }
}
