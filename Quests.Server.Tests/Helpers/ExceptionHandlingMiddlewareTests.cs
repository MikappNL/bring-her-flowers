using Microsoft.AspNetCore.Http;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Helpers.Localization;
using Quests.Server.Helpers.Middleware;

namespace Quests.Server.Tests.Helpers;

public sealed class ExceptionHandlingMiddlewareTests
{
    [Fact]
    public void Not_found_keeps_its_own_message()
    {
        var (status, message) = ExceptionHandlingMiddleware.Map(new EntityNotFoundException("Quest not found."));

        Assert.Equal(StatusCodes.Status404NotFound, status);
        Assert.Equal("Quest not found.", message);
    }

    [Fact]
    public void Forbidden_is_403()
    {
        var (status, _) = ExceptionHandlingMiddleware.Map(new ForbiddenException("Only the maker can do this."));

        Assert.Equal(StatusCodes.Status403Forbidden, status);
    }

    [Fact]
    public void A_rule_that_says_no_is_400_with_its_message()
    {
        var (status, message) = ExceptionHandlingMiddleware.Map(new InvalidOperationException("This quest is already done."));

        Assert.Equal(StatusCodes.Status400BadRequest, status);
        Assert.Equal("This quest is already done.", message);
    }

    [Fact]
    public void Framework_errors_never_show_their_internal_message()
    {
        var (status, message) = ExceptionHandlingMiddleware.Map(new ObjectDisposedException("DbContext"));

        Assert.Equal(StatusCodes.Status500InternalServerError, status);
        Assert.Equal(Messages.Unexpected.En, message);
    }
}
