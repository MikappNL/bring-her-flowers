namespace Quests.Server.Helpers.Extensions;

public static class ConfigurationValidationExtensions
{
    internal static readonly string[] RequiredKeys =
    [
        "ConnectionStrings:DefaultDatabaseConnection",
        "App:FrontendUrl",
        "Email:ApiKey",
        "Email:FromEmail",
        "Email:FromName",
        "Authenticator:Key",
    ];

    /// <summary>
    /// Fails fast outside Development and names every missing key at once, so a misconfigured deploy never starts.
    /// </summary>
    public static void ValidateRequiredConfiguration(this WebApplicationBuilder builder)
    {
        if (!builder.Environment.IsDevelopment())
            builder.Configuration.EnsureRequiredKeysPresent();
    }

    internal static void EnsureRequiredKeysPresent(this IConfiguration configuration)
    {
        var problems = RequiredKeys.Where(key => string.IsNullOrWhiteSpace(configuration[key])).ToList();

        if (configuration.GetSection("CORS").Get<string[]>() is not { Length: > 0 })
            problems.Add("CORS (at least one allowed origin, e.g. CORS__0)");

        if (problems.Count > 0)
            throw new InvalidOperationException($"Missing or invalid configuration: {string.Join(", ", problems)}.");
    }
}
