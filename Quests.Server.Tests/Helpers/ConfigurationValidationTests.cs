using Microsoft.Extensions.Configuration;
using Quests.Server.Helpers.Extensions;

namespace Quests.Server.Tests.Helpers;

public sealed class ConfigurationValidationTests
{
    [Fact]
    public void Names_every_missing_key_at_once()
    {
        var configuration = new ConfigurationBuilder().Build();

        var exception = Assert.Throws<InvalidOperationException>(configuration.EnsureRequiredKeysPresent);

        Assert.Contains("ConnectionStrings:DefaultDatabaseConnection", exception.Message);
        Assert.Contains("App:FrontendUrl", exception.Message);
        Assert.Contains("CORS", exception.Message);
        Assert.Contains("Email:ApiKey", exception.Message);
    }

    [Fact]
    public void Starts_when_everything_is_there()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:DefaultDatabaseConnection"] = "Host=db",
                ["App:FrontendUrl"] = "https://example.org",
                ["CORS:0"] = "https://example.org",
                ["Email:ApiKey"] = "re_test",
                ["Email:FromEmail"] = "quests@example.org",
                ["Email:FromName"] = "Questpin",
                ["Authenticator:Key"] = "a-long-random-key",
            })
            .Build();

        configuration.EnsureRequiredKeysPresent();
    }
}
