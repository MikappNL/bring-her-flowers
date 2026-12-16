using System.Text.Json.Serialization;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data;
using Quests.Server.Helpers.HealthChecks;
using Quests.Server.Helpers.Localization;
using Quests.Server.Logic.Accounts;
using Quests.Server.Models.Shared;

namespace Quests.Server.Helpers.Extensions;

public static class WebApplicationBuilderExtensions
{
    public static void AddApiJson(this WebApplicationBuilder builder) =>
        builder.Services.ConfigureHttpJsonOptions(options =>
            options.SerializerOptions.Converters.Add(new JsonStringEnumConverter()));

    public static void AddDatabase(this WebApplicationBuilder builder)
    {
        var connectionString = DatabaseConnection.ToNpgsql(builder.Configuration.GetConnectionString("DefaultDatabaseConnection"));

        builder.Services.AddDbContext<ApplicationDbContext>(options =>
            options.UseNpgsql(connectionString, npgsql => npgsql.EnableRetryOnFailure(5, TimeSpan.FromSeconds(10), null)));
    }

    public static void AddSessionAuthentication(this WebApplicationBuilder builder)
    {
        builder.Services
            .AddAuthentication(SessionAuthentication.SchemeName)
            .AddScheme<AuthenticationSchemeOptions, SessionAuthentication>(SessionAuthentication.SchemeName, null);
        builder.Services.AddAuthorization();
    }

    public static void AddAppRateLimiting(this WebApplicationBuilder builder) =>
        builder.Services.AddRateLimiter(options =>
        {
            options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
            options.OnRejected = async (context, cancellationToken) =>
                await context.HttpContext.Response.WriteAsJsonAsync(ApiResponse<object>.Fail(Messages.TooManyTries), cancellationToken);

            // A guest account needs nothing but a name, so nothing else stops a script from making thousands; a
            // household behind one connection never starts more than a few.
            options.AddPolicy(RateLimitPolicies.Guests, httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 10, Window = TimeSpan.FromHours(1), QueueLimit = 0 }));

            // The address search is free for fair use; the app already waits for a pause in typing.
            options.AddPolicy(RateLimitPolicies.Places, httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value ?? "anonymous",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));

            // Codes are six digits: per code the tries are counted, and this keeps anyone from asking for code after
            // code, from one connection, to guess more.
            options.AddPolicy(RateLimitPolicies.Codes, httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 20, Window = TimeSpan.FromMinutes(15), QueueLimit = 0 }));

            // A link is a secret of 72 bits; this keeps anyone from trying codes, while a group opening one link
            // together is never stopped.
            options.AddPolicy(RateLimitPolicies.Invites, httpContext => RateLimitPartition.GetFixedWindowLimiter(
                httpContext.Connection.RemoteIpAddress?.ToString() ?? "unknown",
                _ => new FixedWindowRateLimiterOptions { PermitLimit = 30, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
        });

    public static void AddAppCors(this WebApplicationBuilder builder)
    {
        var origins = builder.Configuration.GetSection("CORS").Get<string[]>() ?? [];

        builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
            .WithOrigins(origins)
            .AllowAnyHeader()
            .AllowAnyMethod()
            .SetPreflightMaxAge(TimeSpan.FromHours(1))));
    }

    public static void AddAppHealthChecks(this WebApplicationBuilder builder) =>
        builder.Services.AddHealthChecks().AddCheck<DatabaseHealthCheck>("database");

    public static void AddForwardedHeaders(this WebApplicationBuilder builder) =>
        builder.Services.Configure<ForwardedHeadersOptions>(options =>
        {
            options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
            // Render's load balancer is the only way in, and its addresses are not fixed.
            options.KnownIPNetworks.Clear();
            options.KnownProxies.Clear();
        });
}
