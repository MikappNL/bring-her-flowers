using Npgsql;
using Quests.Server.Data;

namespace Quests.Server.Tests.Data;

public sealed class DatabaseConnectionTests
{
    [Fact]
    public void Reads_the_url_Render_hands_out()
    {
        var result = new NpgsqlConnectionStringBuilder(
            DatabaseConnection.ToNpgsql("postgresql://quests:p%40ss:word@dpg-abc-a.frankfurt-postgres.render.com:6543/quests"));

        Assert.Equal("dpg-abc-a.frankfurt-postgres.render.com", result.Host);
        Assert.Equal(6543, result.Port);
        Assert.Equal("quests", result.Database);
        Assert.Equal("quests", result.Username);
        Assert.Equal("p@ss:word", result.Password);
    }

    [Fact]
    public void Uses_the_default_port_when_the_url_has_none()
    {
        var result = new NpgsqlConnectionStringBuilder(DatabaseConnection.ToNpgsql("postgres://u:p@internal-host/db"));

        Assert.Equal(5432, result.Port);
    }

    [Fact]
    public void Leaves_an_Npgsql_connection_string_alone()
    {
        const string connection = "Host=localhost;Database=quests;Username=postgres;Password=postgres";

        Assert.Equal(connection, DatabaseConnection.ToNpgsql(connection));
    }
}
