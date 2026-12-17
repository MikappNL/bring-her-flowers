using System.ComponentModel.DataAnnotations;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class CrewHangoutTests
{
    private static readonly HangoutRequest Vrijthof = new(50.8489, 5.6880);

    private static async Task<CrewResult> NewCrewAsync(TestWorld world, string name)
    {
        await using var db = world.NewContext();
        return await world.Crew(db).CreateAsync(new CrewRequest(name), TestWorld.Ct);
    }

    [Fact]
    public async Task A_crew_starts_without_a_hangout_and_its_captain_puts_one_on_the_map_for_the_crew()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        Assert.Null(crew.Hangout);

        await using (var db = world.NewContext())
        {
            var placed = await world.Crew(db).SetHangoutAsync(crew.Id, Vrijthof, TestWorld.Ct);
            Assert.Equal(new HangoutResult(50.8489, 5.6880), placed.Hangout);
        }

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext())
            Assert.Equal(new HangoutResult(50.8489, 5.6880), (await world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct)).Hangout);

        await using (var db = world.NewContext())
        {
            await Assert.ThrowsAsync<ForbiddenException>(() => world.Crew(db).SetHangoutAsync(crew.Id, new HangoutRequest(51, 5), TestWorld.Ct));
            await Assert.ThrowsAsync<ForbiddenException>(() => world.Crew(db).RemoveHangoutAsync(crew.Id, TestWorld.Ct));
        }

        await world.SignInAsync("Stranger");
        await using (var db = world.NewContext())
        {
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Crew(db).SetHangoutAsync(crew.Id, Vrijthof, TestWorld.Ct));
            Assert.Empty(await world.Crew(db).ListAsync(TestWorld.Ct));
        }
        _ = sam;
    }

    [Fact]
    public async Task The_captain_moves_the_hangout_or_takes_it_off_the_map()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");

        await using (var db = world.NewContext())
            await world.Crew(db).SetHangoutAsync(crew.Id, Vrijthof, TestWorld.Ct);
        await using (var db = world.NewContext())
            Assert.Equal(new HangoutResult(51.0, 5.9), (await world.Crew(db).SetHangoutAsync(crew.Id, new HangoutRequest(51.0, 5.9), TestWorld.Ct)).Hangout);
        await using (var db = world.NewContext())
            await world.Crew(db).RemoveHangoutAsync(crew.Id, TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.Null(Assert.Single(await world.Crew(check).ListAsync(TestWorld.Ct)).Hangout);
    }

    [Theory]
    [InlineData(50.8, 5.6, true)]
    [InlineData(91, 5.6, false)]
    [InlineData(50.8, -181, false)]
    public void A_hangout_is_a_place_on_earth(double latitude, double longitude, bool valid)
    {
        var request = new HangoutRequest(latitude, longitude);
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true);
        Assert.Equal(valid, results.Count == 0);
    }
}
