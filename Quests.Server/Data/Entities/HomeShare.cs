namespace Quests.Server.Data.Entities;

/// <summary>One friend (exactly or roughly) or one crew (roughly, also who joins later) that sees a home.</summary>
public sealed class HomeShare : BaseDbContent
{
    public HomeShare(Guid homeId, Guid? friendId, Guid? crewId, bool exact)
    {
        HomeId = homeId;
        FriendId = friendId;
        CrewId = crewId;
        Exact = exact;
    }

    public Guid HomeId { get; private set; }
    public Home? Home { get; private set; }
    public Guid? FriendId { get; private set; }
    public Guid? CrewId { get; private set; }
    public bool Exact { get; private set; }
}
