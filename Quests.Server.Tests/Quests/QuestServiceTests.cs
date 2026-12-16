using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Helpers.Exceptions;
using Quests.Server.Logic.Quests;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Requests;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class QuestServiceTests
{
    [Fact]
    public async Task Makes_a_quest_with_its_maker()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync("Jess", AvatarColour.Coral);

        await using (var db = world.NewContext())
        {
            var created = await world.Quests(db).CreateAsync(TestWorld.AQuest("  Bring her coffee  ") with { Description = "  " }, TestWorld.Ct);
            Assert.Equal("Bring her coffee", created.Title);
            Assert.Null(created.Description);
            Assert.True(created.IsMine);
            Assert.Equal(jess.Id, created.Maker.Id);
            Assert.Equal(AvatarColour.Coral, created.Maker.Colour);
        }

        await using var check = world.NewContext();
        var quests = await world.Quests(check).ListAsync(TestWorld.Ct);
        Assert.Equal("Bring her coffee", Assert.Single(quests).Title);
    }

    [Fact]
    public async Task Lists_only_what_the_person_may_see()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest("For someone"), TestWorld.Ct);

        await world.SignInAsync("Stranger");

        await using var check = world.NewContext();
        Assert.Empty(await world.Quests(check).ListAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Only_the_maker_changes_or_removes_a_quest()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess");
        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct)).Id;

        await world.SignInAsync("Stranger");
        await using (var db = world.NewContext())
        {
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Mine now"), TestWorld.Ct));
            await Assert.ThrowsAsync<EntityNotFoundException>(() => world.Quests(db).DeleteAsync(questId, TestWorld.Ct));
        }

        await using var check = world.NewContext();
        Assert.Equal("Bring her flowers", (await check.Quests.SingleAsync(TestWorld.Ct)).Title);
    }

    [Fact]
    public async Task The_maker_changes_and_removes_it()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct)).Id;

        await using (var db = world.NewContext())
        {
            var updated = await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Bring her tulips", points: 100), TestWorld.Ct);
            Assert.Equal("Bring her tulips", updated.Title);
            Assert.Equal(100, updated.Points);
        }

        await using (var db = world.NewContext())
            await world.Quests(db).DeleteAsync(questId, TestWorld.Ct);

        await using var check = world.NewContext();
        Assert.False(await check.Quests.AnyAsync(TestWorld.Ct));
    }

    [Fact]
    public async Task Stops_a_runaway_maker()
    {
        var world = new TestWorld();
        var jess = await world.SignInAsync();
        await using (var seed = world.NewContext())
        {
            for (var i = 0; i < QuestRules.MaxOpenPerMaker; i++)
                seed.Quests.Add(new Quest(jess.Id, Guid.NewGuid(), false, QuestRules.Clean(TestWorld.AQuest())));
            await seed.SaveChangesAsync(TestWorld.Ct);
        }

        await using var db = world.NewContext();
        await Assert.ThrowsAsync<RuleException>(() => world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct));
    }

    public static TheoryData<QuestRequest> Invalid => new()
    {
        TestWorld.AQuest("   "),
        TestWorld.AQuest(new string('x', 61)),
        TestWorld.AQuest(points: 30),
        TestWorld.AQuest() with { Latitude = 91 },
        TestWorld.AQuest() with { Longitude = -181 },
        TestWorld.AQuest() with { Description = new string('x', 301) },
        TestWorld.AQuest() with { Kind = (QuestKind)42 },
    };

    [Theory]
    [MemberData(nameof(Invalid))]
    public void Refuses_what_does_not_make_a_quest(QuestRequest request)
    {
        var results = new List<ValidationResult>();
        Assert.False(Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true));
    }
}
