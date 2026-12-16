using System.Text.Json;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Helpers.Localization;
using Quests.Server.Helpers.Middleware;

namespace Quests.Server.Helpers.Extensions;

public static class WebApplicationExtensions
{
    /// <summary>Answers in English or Dutch, following the request's Accept-Language.</summary>
    public static void UseAppLanguages(this WebApplication app) =>
        app.UseMiddleware<LanguageMiddleware>();

    public static void UseExceptionHandling(this WebApplication app) =>
        app.UseMiddleware<ExceptionHandlingMiddleware>();

    public static void UseSecurityHeaders(this WebApplication app) =>
        app.Use(async (context, next) =>
        {
            var headers = context.Response.Headers;
            headers.XContentTypeOptions = "nosniff";
            headers["Referrer-Policy"] = "no-referrer";
            headers.XFrameOptions = "DENY";
            // The API only serves JSON.
            headers.ContentSecurityPolicy = "default-src 'none'; frame-ancestors 'none'";
            await next();
        });

    public static void MapAppHealthChecks(this WebApplication app)
    {
        var options = new HealthCheckOptions
        {
            ResponseWriter = (context, report) =>
            {
                context.Response.ContentType = "application/json";
                return context.Response.WriteAsync(JsonSerializer.Serialize(new { status = report.Status.ToString() }));
            },
        };

        // Render probes this path and only switches to a new deploy once it answers healthy.
        app.MapHealthChecks("/api/v1/health", options);
    }

    /// <summary>Migrations run on startup; a failure stops the app so a broken schema is never served.</summary>
    public static async Task MigrateDatabaseAsync(this WebApplication app)
    {
        await using var scope = app.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ApplicationDbContext>();
        try
        {
            await db.Database.MigrateAsync();
        }
        catch (Exception exception)
        {
            app.Logger.LogCritical(exception, "Applying database migrations failed.");
            throw;
        }
    }
}
