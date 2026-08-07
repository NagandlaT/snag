using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Snag.Api.Migrations
{
    /// <inheritdoc />
    public partial class DocumentTestCaseAndCaption : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Caption",
                table: "Documents",
                type: "TEXT",
                maxLength: 200,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TestCaseId",
                table: "Documents",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Documents_TestCaseId",
                table: "Documents",
                column: "TestCaseId");

            migrationBuilder.AddForeignKey(
                name: "FK_Documents_TestCases_TestCaseId",
                table: "Documents",
                column: "TestCaseId",
                principalTable: "TestCases",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Documents_TestCases_TestCaseId",
                table: "Documents");

            migrationBuilder.DropIndex(
                name: "IX_Documents_TestCaseId",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "Caption",
                table: "Documents");

            migrationBuilder.DropColumn(
                name: "TestCaseId",
                table: "Documents");
        }
    }
}
