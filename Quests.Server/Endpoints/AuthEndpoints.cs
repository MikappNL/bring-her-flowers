using Quests.Server.Helpers.Extensions;
using Quests.Server.Logic.Accounts;
using Quests.Server.Logic.Passkeys;
using Quests.Server.Models.Requests;

namespace Quests.Server.Endpoints;

public static class AuthEndpoints
{
    public static void MapAuthEndpoints(this RouteGroupBuilder api)
    {
        var auth = api.MapGroup("/auth");

        auth.MapPost("/guest", async (StartAsGuestRequest request, AccountService accounts, CancellationToken ct) =>
                ApiResults.Ok(await accounts.StartAsGuestAsync(request, ct)))
            .Validate<StartAsGuestRequest>()
            .RequireRateLimiting(RateLimitPolicies.Guests);

        auth.MapPost("/email", async (EmailRequest request, EmailCodeService service, CancellationToken ct) =>
            {
                await service.SendSignInCodeAsync(request.Email, ct);
                return TypedResults.NoContent();
            })
            .Validate<EmailRequest>()
            .RequireRateLimiting(RateLimitPolicies.Codes);

        auth.MapPost("/email/sign-in", async (EmailCodeRequest request, EmailCodeService service, CancellationToken ct) =>
                ApiResults.Ok(await service.SignInAsync(request.Email, request.Code, ct)))
            .Validate<EmailCodeRequest>()
            .RequireRateLimiting(RateLimitPolicies.Codes);

        auth.MapPost("/passkey/options", async (PasskeyService service, HttpContext http) =>
                ApiResults.Ok(await service.StartSignInAsync(http)))
            .RequireRateLimiting(RateLimitPolicies.Codes);

        auth.MapPost("/passkey/sign-in", async (PasskeySignInRequest request, PasskeyService service, HttpContext http, CancellationToken ct) =>
                ApiResults.Ok(await service.SignInAsync(request, http, ct)))
            .Validate<PasskeySignInRequest>()
            .RequireRateLimiting(RateLimitPolicies.Codes);

        auth.MapPost("/sign-out", async (AccountService accounts, CancellationToken ct) =>
            {
                await accounts.SignOutAsync(ct);
                return TypedResults.NoContent();
            })
            .RequireAuthorization();
    }
}
