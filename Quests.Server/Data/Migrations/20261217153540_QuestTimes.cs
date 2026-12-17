using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class QuestTimes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTime>(
                name: "EndsOn",
                table: "Quests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "StartsOn",
                table: "Quests",
                type: "timestamp with time zone",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "EndsOn",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "StartsOn",
                table: "Quests");
        }
    }
}
