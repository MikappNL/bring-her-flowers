using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

/// <summary>
/// A quest the maker wants ticked off at the spot. The phone of whoever does it compares its own location with the pin,
/// so the API only keeps the maker's choice and never learns where anyone is.
/// </summary>
public sealed class OnlyAtSpotTests
{
    [Fact]
    public async Task It_is_off_unless_the_maker_switches_it_on()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        await using var db = world.NewContext();

        Assert.False((await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct)).OnlyAtSpot);
        Assert.True((await world.Quests(db).CreateAsync(TestWorld.AQuest() with { OnlyAtSpot = true }, TestWorld.Ct)).OnlyAtSpot);
    }

    [Fact]
    public async Task The_maker_switches_it_later_and_an_older_app_leaves_it_as_it_is()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct)).Id;

        await using (var db = world.NewContext())
            Assert.True((await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { OnlyAtSpot = true }, TestWorld.Ct)).OnlyAtSpot);

        // An app from before this switch sends no value at all.
        await using (var db = world.NewContext())
            Assert.True((await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Bring her tulips"), TestWorld.Ct)).OnlyAtSpot);

        await using (var db = world.NewContext())
            Assert.False((await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { OnlyAtSpot = false }, TestWorld.Ct)).OnlyAtSpot);
    }

    [Fact]
    public async Task Whoever_may_do_it_sees_that_it_is_ticked_off_at_the_spot()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest() with { ForWholeCrew = true, OnlyAtSpot = true }, TestWorld.Ct);

        string crewCode;
        await using (var db = world.NewContext())
            crewCode = (await world.Crew(db).ListAsync(TestWorld.Ct)).Single().JoinCode;
        await world.SignInAsync("Kim");
        await using (var db = world.NewContext()) await world.Crew(db).JoinAsync(crewCode, TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.True(Assert.Single(await world.Quests(check).ListAsync(TestWorld.Ct)).OnlyAtSpot);
    }
}
