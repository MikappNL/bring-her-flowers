using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Quests.Server.Data.Migrations
{
    /// <inheritdoc />
    public partial class Completing : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Points",
                table: "Users",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "AwardedPoints",
                table: "Quests",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "CompletedById",
                table: "Quests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "CompletedOn",
                table: "Quests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Quests_CompletedById",
                table: "Quests",
                column: "CompletedById");

            migrationBuilder.AddForeignKey(
                name: "FK_Quests_Users_CompletedById",
                table: "Quests",
                column: "CompletedById",
                principalTable: "Users",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Quests_Users_CompletedById",
                table: "Quests");

            migrationBuilder.DropIndex(
                name: "IX_Quests_CompletedById",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "Points",
                table: "Users");

            migrationBuilder.DropColumn(
                name: "AwardedPoints",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "CompletedById",
                table: "Quests");

            migrationBuilder.DropColumn(
                name: "CompletedOn",
                table: "Quests");
        }
    }
}
