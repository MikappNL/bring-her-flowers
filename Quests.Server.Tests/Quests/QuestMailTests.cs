using Microsoft.EntityFrameworkCore;
using Quests.Server.Data.Entities;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Requests;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Quests;

public sealed class QuestMailTests
{
    /// <summary>Jess and Sam in one crew, Sam with an address; Jess is signed in at the end.</summary>
    private static async Task<(User Jess, User Sam)> CrewAsync(TestWorld world, Language samLanguage = Language.En, string? samEmail = "sam@example.com")
    {
        var jess = await world.SignInAsync("Jess");
        string code;
        await using (var db = world.NewContext())
            code = (await world.Quests(db).CreateAsync(TestWorld.AQuest("First"), TestWorld.Ct)).ShareCode!;

        var sam = await world.SignInAsync("Sam");
        await using (var db = world.NewContext())
        {
            await world.Invites(db).JoinAsync(code, TestWorld.Ct);
            var stored = await db.Users.SingleAsync(u => u.Id == sam.Id, TestWorld.Ct);
            if (samEmail is not null) stored.SetEmail(samEmail);
            stored.SetLanguage(samLanguage);
            await db.SaveChangesAsync(TestWorld.Ct);
        }

        world.CurrentUser.UserId = jess.Id;
        return (jess, sam);
    }

    [Fact]
    public async Task Mails_whoever_a_new_quest_is_for_in_their_own_language()
    {
        var world = new TestWorld();
        var (_, sam) = await CrewAsync(world, Language.Nl);

        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest("Bring <b>tulips</b>") with { InviteeIds = [sam.Id] }, TestWorld.Ct);

        var mail = Assert.Single(world.Mail.Pending());
        Assert.Equal("sam@example.com", mail.To);
        Assert.Equal("Jess heeft een quest voor je: Bring <b>tulips</b>", mail.Subject);
        Assert.Contains("https://questpin.example", mail.Text);
        Assert.Contains("Bring &lt;b&gt;tulips&lt;/b&gt;", mail.Html);
        Assert.DoesNotContain("<b>tulips", mail.Html);
    }

    [Fact]
    public async Task Mails_only_people_who_were_added_by_a_change()
    {
        var world = new TestWorld();
        var (_, sam) = await CrewAsync(world);

        Guid questId;
        await using (var db = world.NewContext())
            questId = (await world.Quests(db).CreateAsync(TestWorld.AQuest(), TestWorld.Ct)).Id;
        Assert.Empty(world.Mail.Pending());

        await using (var db = world.NewContext())
            await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest() with { InviteeIds = [sam.Id] }, TestWorld.Ct);
        Assert.Single(world.Mail.Pending());

        await using (var db = world.NewContext())
            await world.Quests(db).UpdateAsync(questId, TestWorld.AQuest("Roses") with { InviteeIds = [sam.Id] }, TestWorld.Ct);
        Assert.Empty(world.Mail.Pending());
    }

    [Fact]
    public async Task Mails_nobody_without_an_address_or_who_turned_it_off()
    {
        var world = new TestWorld();
        var (_, guest) = await CrewAsync(world, samEmail: null);

        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest() with { InviteeIds = [guest.Id] }, TestWorld.Ct);
        Assert.Empty(world.Mail.Pending());

        world.CurrentUser.UserId = guest.Id;
        await using (var db = world.NewContext())
        {
            var stored = await db.Users.SingleAsync(u => u.Id == guest.Id, TestWorld.Ct);
            stored.SetEmail("sam@example.com");
            await db.SaveChangesAsync(TestWorld.Ct);
            var me = await world.Me(db).UpdateAsync(new UpdateMeRequest { EmailOnNewQuest = false }, TestWorld.Ct);
            Assert.False(me.EmailOnNewQuest);
        }

        var jess = await world.NewContext().Users.SingleAsync(u => u.Name == "Jess", TestWorld.Ct);
        world.CurrentUser.UserId = jess.Id;
        await using (var db = world.NewContext())
            await world.Quests(db).CreateAsync(TestWorld.AQuest("Again") with { InviteeIds = [guest.Id] }, TestWorld.Ct);
        Assert.Empty(world.Mail.Pending());
    }

    [Fact]
    public async Task Everyone_starts_with_the_mail_on()
    {
        var world = new TestWorld();
        await world.SignInAsync();
        await using var db = world.NewContext();
        Assert.True((await world.Me(db).GetAsync(TestWorld.Ct)).EmailOnNewQuest);
    }
}
