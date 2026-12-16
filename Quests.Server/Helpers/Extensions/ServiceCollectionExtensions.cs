using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Interfaces;

namespace Quests.Server.Helpers.Extensions;

public static class ServiceCollectionExtensions
{
    public static void AddAppServices(this IServiceCollection services)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, CurrentUser>();
        services.AddScoped<AccountService>();
        services.AddScoped<MeService>();
    }
}
