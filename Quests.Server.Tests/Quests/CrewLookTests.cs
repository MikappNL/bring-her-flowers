using Quests.Server.Helpers.Exceptions;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Requests;
using Quests.Server.Models.Results;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class CrewLookTests
{
    private static async Task<CrewResult> NewCrewAsync(TestWorld world, string name)
    {
        await using var db = world.NewContext();
        return await world.Crew(db).CreateAsync(new CrewRequest(name), TestWorld.Ct);
    }

    [Fact]
    public async Task A_new_crew_gets_a_colour_and_an_emblem_none_of_ones_other_crews_has()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");

        var crews = new List<CrewResult>();
        for (var i = 0; i < Enum.GetValues<CrewColour>().Length; i++)
            crews.Add(await NewCrewAsync(world, $"Crew {i}"));

        Assert.Equal(crews.Count, crews.Select(c => c.Colour).Distinct().Count());
        Assert.Equal(crews.Count, crews.Select(c => c.Emblem).Distinct().Count());
    }

    [Fact]
    public async Task A_quest_makers_first_crew_gets_a_look_too()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct);

        await using var check = world.NewContext();
        var crew = Assert.Single(await world.Crew(check).ListAsync(TestWorld.Ct));
        Assert.Equal(CrewColour.Teal, crew.Colour);
        Assert.Equal(CrewEmblem.Star, crew.Emblem);
    }

    [Fact]
    public async Task Only_the_captain_picks_the_crews_colour_and_emblem()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        var crew = await NewCrewAsync(world, "Family");
        var look = new CrewLookRequest(CrewColour.Coral, CrewEmblem.Anchor);

        await using (var db = world.NewContext())
        {
            var changed = await world.Crew(db).SetLookAsync(crew.Id, look, TestWorld.Ct);
            Assert.Equal((CrewColour.Coral, CrewEmblem.Anchor), (changed.Colour, changed.Emblem));
        }

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext())
            await world.Crew(db).JoinAsync(crew.JoinCode, TestWorld.Ct);
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<ForbiddenException>(() => world.Crew(db).SetLookAsync(crew.Id, look with { Colour = CrewColour.Blue }, TestWorld.Ct));

        await world.SignInAsync("Stranger");
        await using (var db = world.NewContext())
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Crew(db).SetLookAsync(crew.Id, look, TestWorld.Ct));

        world.CurrentUser.UserId = sam.Id;
        await using var check = world.NewContext();
        Assert.Equal(CrewColour.Coral, Assert.Single(await world.Crew(check).ListAsync(TestWorld.Ct)).Colour);
    }
}
