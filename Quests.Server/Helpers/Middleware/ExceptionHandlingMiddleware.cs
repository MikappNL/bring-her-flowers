using Microsoft.EntityFrameworkCore;
using Npgsql;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Shared;

namespace Quests.Server.Helpers.Middleware;

/// <summary>Turns exceptions into the <see cref="ApiResponse{T}"/> envelope with a matching status code.</summary>
public sealed class ExceptionHandlingMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;

    public ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            // The client went away; there is nobody left to answer.
        }
        catch (Exception exception) when (!context.Response.HasStarted)
        {
            var (statusCode, message) = Map(exception);

            if (statusCode >= StatusCodes.Status500InternalServerError)
                _logger.LogError(exception, "Unhandled exception for {Method} {Path}", context.Request.Method, context.Request.Path);
            else
                _logger.LogWarning("{StatusCode} for {Method} {Path}: {Message}", statusCode, context.Request.Method, context.Request.Path, exception.Message);

            context.Response.Clear();
            context.Response.StatusCode = statusCode;
            await context.Response.WriteAsJsonAsync(ApiResponse<object>.Fail(message));
        }
    }

    internal static (int StatusCode, string Message) Map(Exception exception) => exception switch
    {
        EntityNotFoundException e => (StatusCodes.Status404NotFound, e.Message),
        ForbiddenException e => (StatusCodes.Status403Forbidden, e.Message),
        UnauthorizedAccessException e => (StatusCodes.Status401Unauthorized, e.Message),
        BadHttpRequestException e => (e.StatusCode, Messages.UnreadableRequest),
        DbUpdateConcurrencyException => (StatusCodes.Status409Conflict, Messages.Conflict),
        DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } } =>
            (StatusCodes.Status409Conflict, Messages.Conflict),
        // Only the exact type: framework subclasses (e.g. ObjectDisposedException) carry internal messages.
        InvalidOperationException e when e.GetType() == typeof(InvalidOperationException) => (StatusCodes.Status400BadRequest, e.Message),
        _ => (StatusCodes.Status500InternalServerError, Messages.Unexpected),
    };
}
