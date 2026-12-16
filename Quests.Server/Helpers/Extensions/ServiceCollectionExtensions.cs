using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Email;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Logic.Places;
using Quests.Server.Logic.Quests;

namespace Quests.Server.Helpers.Extensions;

public static class ServiceCollectionExtensions
{
    public static void AddAppServices(this IServiceCollection services, IConfiguration configuration)
    {
        services.AddSingleton(TimeProvider.System);
        services.AddHttpContextAccessor();
        services.AddScoped<ICurrentUser, CurrentUser>();
        services.AddScoped<AccountService>();
        services.AddScoped<MeService>();
        services.AddScoped<QuestService>();
        services.AddScoped<InviteService>();
        services.AddScoped<CrewService>();
        services.AddScoped<EmailCodeService>();

        var email = configuration.GetSection("Email").Get<EmailOptions>() ?? new EmailOptions();
        services.AddSingleton(email);
        services.AddSingleton(configuration.GetSection("App").Get<AppOptions>() ?? new AppOptions());
        services.AddSingleton<MailQueue>();
        services.AddHostedService<MailSender>();
        if (string.IsNullOrWhiteSpace(email.ApiKey))
            services.AddSingleton<IEmailClient, LoggingEmailClient>();
        else
            services.AddHttpClient<IEmailClient, ResendEmailClient>(http => http.Timeout = TimeSpan.FromSeconds(15));
        services.AddHttpClient<PlaceSearch>(http =>
        {
            http.BaseAddress = new Uri(PlaceSearch.BaseAddress);
            http.Timeout = TimeSpan.FromSeconds(5);
            // Photon asks clients to say who they are.
            http.DefaultRequestHeaders.UserAgent.ParseAdd("Questpin/1.0");
        });
    }
}
