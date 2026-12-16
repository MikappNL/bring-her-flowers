using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Localization;
using Quests.Server.Models.Shared;

namespace Quests.Server.Helpers.Filters;

/// <summary>
/// Validates the request body's DataAnnotations (and <see cref="IValidatableObject"/>) before the endpoint runs and
/// answers with the <see cref="ApiResponse{T}"/> envelope, which the built-in validation (ProblemDetails) would not.
/// </summary>
public sealed class ValidationFilter<TRequest> : IEndpointFilter where TRequest : class
{
    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var request = context.Arguments.OfType<TRequest>().FirstOrDefault();
        if (request is null)
            return TypedResults.BadRequest(ApiResponse<object>.Fail(Messages.MissingBody));

        var results = new List<ValidationResult>();
        if (!Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true))
        {
            var errors = results
                .Select(r => r.ErrorMessage ?? Messages.CheckInput)
                .Distinct()
                .ToArray();
            return TypedResults.BadRequest(ApiResponse<object>.Fail(errors));
        }

        return await next(context);
    }
}
