using System.ComponentModel.DataAnnotations;
using Quests.Server.Models.Enums;
using Quests.Server.Models.Requests;
using Quests.Server.Tests.Support;

namespace Quests.Server.Tests.Accounts;

public sealed class MeServiceTests
{
    [Fact]
    public async Task Changes_only_what_is_sent()
    {
        var world = new TestWorld();
        await world.SignInAsync("Jess", AvatarColour.Pink);

        await using (var db = world.NewContext())
            await world.Me(db).UpdateAsync(new UpdateMeRequest { HideCompleted = true }, TestWorld.Ct);

        await using var check = world.NewContext();
        var me = await world.Me(check).GetAsync(TestWorld.Ct);
        Assert.Equal("Jess", me.Name);
        Assert.Equal(AvatarColour.Pink, me.Colour);
        Assert.True(me.HideCompleted);
    }

    [Fact]
    public async Task Sets_and_clears_the_emoji()
    {
        var world = new TestWorld();
        await world.SignInAsync();

        await using (var db = world.NewContext())
            await world.Me(db).UpdateAsync(new UpdateMeRequest { SetEmoji = true, Emoji = "🌷", Colour = AvatarColour.Violet }, TestWorld.Ct);
        await using (var db = world.NewContext())
            Assert.Equal("🌷", (await world.Me(db).GetAsync(TestWorld.Ct)).Emoji);

        await using (var db = world.NewContext())
            await world.Me(db).UpdateAsync(new UpdateMeRequest { SetEmoji = true, Emoji = "" }, TestWorld.Ct);

        await using var check = world.NewContext();
        var me = await world.Me(check).GetAsync(TestWorld.Ct);
        Assert.Null(me.Emoji);
        Assert.Equal(AvatarColour.Violet, me.Colour);
    }

    [Fact]
    public async Task Renames_and_switches_language()
    {
        var world = new TestWorld();
        await world.SignInAsync();

        await using (var db = world.NewContext())
            await world.Me(db).UpdateAsync(new UpdateMeRequest { Name = " Jessie ", Language = Language.Nl }, TestWorld.Ct);

        await using var check = world.NewContext();
        var me = await world.Me(check).GetAsync(TestWorld.Ct);
        Assert.Equal("Jessie", me.Name);
        Assert.Equal(Language.Nl, me.Language);
    }

    [Fact]
    public async Task Someone_who_is_not_signed_in_gets_nothing()
    {
        var world = new TestWorld();

        await using var db = world.NewContext();
        await Assert.ThrowsAsync<UnauthorizedAccessException>(() => world.Me(db).GetAsync(TestWorld.Ct));
    }

    [Theory]
    [InlineData("   ")]
    [InlineData("This name is far too long to fit on a pin")]
    public void Refuses_an_empty_or_long_name(string name) =>
        Assert.NotEmpty(Validate(new UpdateMeRequest { Name = name }));

    [Theory]
    [InlineData("🌷", true)]
    [InlineData("👩‍👩‍👧", true)]
    [InlineData("👍🏽", true)]
    [InlineData("", true)]
    [InlineData("🌷🌷", false)]
    [InlineData("J", false)]
    [InlineData("hi", false)]
    public void Takes_one_emoji_or_none(string emoji, bool valid) =>
        Assert.Equal(valid, Validate(new UpdateMeRequest { SetEmoji = true, Emoji = emoji }).Count == 0);

    private static List<ValidationResult> Validate(object request)
    {
        var results = new List<ValidationResult>();
        Validator.TryValidateObject(request, new ValidationContext(request), results, validateAllProperties: true);
        return results;
    }
}
