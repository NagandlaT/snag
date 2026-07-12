using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Snag.Api.Data;
using Snag.Api.Middleware;
using Snag.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// ---- Configuration ----
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? "Data Source=snag.db";
var corsOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>()
    ?? new[] { "http://localhost:5173" };

// ---- Services ----
builder.Services.AddDbContext<SnagDbContext>(options =>
    options.UseSqlite(connectionString));

builder.Services.AddScoped<DisplayIdService>();
builder.Services.AddSingleton<FileStorageService>();

builder.Services.AddControllers()
    .AddJsonOptions(o =>
    {
        // Serialise enums as their string names (matches the DB and the frontend).
        o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter());
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

const string CorsPolicy = "SnagCors";
builder.Services.AddCors(options =>
{
    options.AddPolicy(CorsPolicy, policy =>
        policy.WithOrigins(corsOrigins)
              .AllowAnyHeader()
              .AllowAnyMethod());
});

var app = builder.Build();

// ---- Migrate + seed on startup ----
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<SnagDbContext>();
    await db.Database.MigrateAsync();
    await DbSeeder.SeedAsync(db);
}

// ---- Pipeline ----
app.UseMiddleware<ExceptionMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors(CorsPolicy);
app.MapControllers();

app.Run();
