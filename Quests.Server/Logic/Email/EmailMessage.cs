namespace Quests.Server.Logic.Email;

public sealed record EmailMessage(string To, string Subject, string Html, string Text);
