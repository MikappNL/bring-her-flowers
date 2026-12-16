using Npgsql;

namespace Quests.Server.Data;

public static class DatabaseConnection
{
    /// <summary>
    /// Render hands out its database as a URL (<c>postgresql://user:password@host/database</c>), which Npgsql does not
    /// read; this turns one into Npgsql's own format. Anything else is passed on as it is.
    /// </summary>
    public static string? ToNpgsql(string? connection)
    {
        if (connection is null
            || !Uri.TryCreate(connection, UriKind.Absolute, out var uri)
            || uri.Scheme is not ("postgres" or "postgresql"))
        {
            return connection;
        }

        var credentials = uri.UserInfo.Split(':', 2);
        return new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.IsDefaultPort || uri.Port < 0 ? 5432 : uri.Port,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(credentials[0]),
            Password = credentials.Length > 1 ? Uri.UnescapeDataString(credentials[1]) : null,
        }.ConnectionString;
    }
}
