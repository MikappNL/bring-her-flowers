using Microsoft.AspNetCore.Identity;
using Quests.Server.Data.Entities;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Admin;
using Quests.Server.Logic.Friends;
using Quests.Server.Logic.Homes;
using Quests.Server.Logic.Authenticator;
using Quests.Server.Logic.Passkeys;
using Quests.Server.Logic.Email;
using Quests.Server.Logic.Interfaces;
using Quests.Server.Logic.Places;
using Quests.Server.Logic.Push;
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
        services.AddScoped<FriendService>();
        services.AddScoped<HomeService>();
        services.AddScoped<EmailCodeService>();
        services.AddScoped<AuthenticatorService>();
        services.AddScoped<PasskeyService>();
        services.AddScoped<AdminService>();
        services.AddSingleton(configuration.GetSection("Admin").Get<AdminOptions>() ?? new AdminOptions());
        services.AddSingleton(new AuthenticatorKeys(configuration.GetSection("Authenticator").Get<AuthenticatorOptions>() ?? new AuthenticatorOptions()));

        var email = configuration.GetSection("Email").Get<EmailOptions>() ?? new EmailOptions();
        services.AddSingleton(email);
        var app = configuration.GetSection("App").Get<AppOptions>() ?? new AppOptions();
        services.AddSingleton(app);

        // Identity's passkey checks without the rest of Identity: PasskeyStore reads Questpin's own tables.
        services.AddDataProtection();
        services.AddIdentityCore<User>().AddUserStore<PasskeyStore>();
        services.AddScoped<IPasskeyHandler<User>, PasskeyHandler<User>>();
        services.Configure<IdentityPasskeyOptions>(options => PasskeySetup.Configure(options, app));
        services.AddSingleton<MailQueue>();
        services.AddHostedService<MailSender>();
        if (string.IsNullOrWhiteSpace(email.ApiKey))
            services.AddSingleton<IEmailClient, LoggingEmailClient>();
        else
            services.AddHttpClient<IEmailClient, ResendEmailClient>(http => http.Timeout = TimeSpan.FromSeconds(15));
        services.AddScoped<PushDevices>();
        services.AddSingleton<PushQueue>();
        services.AddHostedService<PushSender>();
        var push = configuration.GetSection("Firebase").Get<PushOptions>() ?? new PushOptions();
        if (string.IsNullOrWhiteSpace(push.ServiceAccount))
            services.AddSingleton<IPushClient, LoggingPushClient>();
        else
            services.AddSingleton<IPushClient>(new FirebasePushClient(push));
        services.AddHttpClient<PlaceSearch>(http =>
        {
            http.Timeout = TimeSpan.FromSeconds(5);
            // Free services ask clients to say who they are and where to find them.
            http.DefaultRequestHeaders.UserAgent.ParseAdd("Questpin/1.0 (+https://www.questpin.nl)");
        });
    }
}
