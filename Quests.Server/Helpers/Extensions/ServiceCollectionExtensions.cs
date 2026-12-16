using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Logic.Places;
using Quests.Server.Logic.Quests;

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
        services.AddScoped<QuestService>();
        services.AddScoped<InviteService>();
        services.AddScoped<CrewService>();
        services.AddHttpClient<PlaceSearch>(http =>
        {
            http.BaseAddress = new Uri(PlaceSearch.BaseAddress);
            http.Timeout = TimeSpan.FromSeconds(5);
            // Photon asks clients to say who they are.
            http.DefaultRequestHeaders.UserAgent.ParseAdd("SideQuests/1.0");
        });
    }
}
