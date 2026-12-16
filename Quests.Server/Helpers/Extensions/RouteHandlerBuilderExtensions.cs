using Quests.Server.Helpers.Filters;

namespace Quests.Server.Helpers.Extensions;

public static class RouteHandlerBuilderExtensions
{
    /// <summary>Validate the body before the handler runs.</summary>
    public static RouteHandlerBuilder Validate<TRequest>(this RouteHandlerBuilder builder) where TRequest : class =>
        builder.AddEndpointFilter<ValidationFilter<TRequest>>();
}
