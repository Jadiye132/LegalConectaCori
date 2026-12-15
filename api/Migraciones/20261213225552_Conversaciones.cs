using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LegalConecta.Migraciones
{
    /// <inheritdoc />
    public partial class Conversaciones : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "Segundos",
                table: "Mensaje",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "VideoLlamada",
                table: "Mensaje",
                type: "bit",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "AbogadoLeido",
                table: "Casos",
                type: "int",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<int>(
                name: "ClienteLeido",
                table: "Casos",
                type: "int",
                nullable: false,
                defaultValue: 0);

            // Las conversaciones anteriores ya estaban disponibles antes de activar los contadores.
            migrationBuilder.Sql("""
                EXEC(N'UPDATE c SET ClienteLeido = COALESCE(m.ultimo, 0), AbogadoLeido = COALESCE(m.ultimo, 0)
                FROM Casos c OUTER APPLY (SELECT MAX(Id) AS ultimo FROM Mensaje WHERE CasoId = c.Id) m');
                """);

            migrationBuilder.CreateTable(
                name: "LlamadaActiva",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    CasoId = table.Column<int>(type: "int", nullable: false),
                    Origen = table.Column<int>(type: "int", nullable: false),
                    Destino = table.Column<int>(type: "int", nullable: false),
                    Video = table.Column<bool>(type: "bit", nullable: false),
                    Oferta = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Respuesta = table.Column<string>(type: "nvarchar(max)", nullable: true),
                    Contestada = table.Column<DateTime>(type: "datetime2", nullable: true),
                    OrigenHasta = table.Column<DateTime>(type: "datetime2", nullable: false),
                    DestinoHasta = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_LlamadaActiva", x => x.Id);
                    table.ForeignKey(
                        name: "FK_LlamadaActiva_AspNetUsers_Destino",
                        column: x => x.Destino,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_LlamadaActiva_AspNetUsers_Origen",
                        column: x => x.Origen,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id");
                    table.ForeignKey(
                        name: "FK_LlamadaActiva_Casos_CasoId",
                        column: x => x.CasoId,
                        principalTable: "Casos",
                        principalColumn: "Id");
                });

            migrationBuilder.CreateIndex(
                name: "IX_LlamadaActiva_CasoId",
                table: "LlamadaActiva",
                column: "CasoId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_LlamadaActiva_Destino",
                table: "LlamadaActiva",
                column: "Destino");

            migrationBuilder.CreateIndex(
                name: "IX_LlamadaActiva_Origen",
                table: "LlamadaActiva",
                column: "Origen");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "LlamadaActiva");

            migrationBuilder.DropColumn(
                name: "Segundos",
                table: "Mensaje");

            migrationBuilder.DropColumn(
                name: "VideoLlamada",
                table: "Mensaje");

            migrationBuilder.DropColumn(
                name: "AbogadoLeido",
                table: "Casos");

            migrationBuilder.DropColumn(
                name: "ClienteLeido",
                table: "Casos");
        }
    }
}
