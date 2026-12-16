using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class Sharing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ShareCode",
                table: "Quests",
                type: "character varying(12)",
                maxLength: 12,
                nullable: false,
                defaultValue: "");

            // Quests from before get a code of their own before the unique index needs one. 12 hex characters (48
            // bits) fit the column and are still far too many to guess behind the rate limit.
            migrationBuilder.Sql("""UPDATE "Quests" SET "ShareCode" = substr(md5(random()::text || "Id"::text), 1, 12) WHERE "ShareCode" = '';""");

            migrationBuilder.CreateTable(
                name: "CrewMembers",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    MemberId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastUpdatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CrewMembers", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CrewMembers_Users_MemberId",
                        column: x => x.MemberId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_CrewMembers_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "QuestInvitees",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    QuestId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    LastUpdatedOn = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_QuestInvitees", x => x.Id);
                    table.ForeignKey(
                        name: "FK_QuestInvitees_Quests_QuestId",
                        column: x => x.QuestId,
                        principalTable: "Quests",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_QuestInvitees_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Quests_ShareCode",
                table: "Quests",
                column: "ShareCode",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_CrewMembers_MemberId",
                table: "CrewMembers",
                column: "MemberId");

            migrationBuilder.CreateIndex(
                name: "IX_CrewMembers_UserId_MemberId",
                table: "CrewMembers",
                columns: new[] { "UserId", "MemberId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_QuestInvitees_QuestId_UserId",
                table: "QuestInvitees",
                columns: new[] { "QuestId", "UserId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_QuestInvitees_UserId",
                table: "QuestInvitees",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CrewMembers");

            migrationBuilder.DropTable(
                name: "QuestInvitees");

            migrationBuilder.DropIndex(
                name: "IX_Quests_ShareCode",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "ShareCode",
                table: "Quests");
        }
    }
}
