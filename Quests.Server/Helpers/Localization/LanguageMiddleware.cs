namespace Quests.Server.Helpers.Localization;

/// <summary>Sets <see cref="Text.Current"/> for the rest of the request from its Accept-Language header.</summary>
public sealed class LanguageMiddleware
{
    private readonly RequestDelegate _next;

    public LanguageMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public Task InvokeAsync(HttpContext context)
    {
        Text.Current = Text.FromAcceptLanguage(context.Request.Headers.AcceptLanguage);
        return _next(context);
    }
}
