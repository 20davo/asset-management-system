using System.Net;
using System.Net.Http.Json;
using AssetManagement.Api.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace AssetManagement.Api.IntegrationTests;

[Collection("Integration")]
public class CheckoutDueDateTests
{
    private readonly IntegrationTestFixture _fixture;

    public CheckoutDueDateTests(IntegrationTestFixture fixture)
    {
        _fixture = fixture;
    }

    [Theory]
    [InlineData(0, "")]
    [InlineData(2, "+02:00")]
    public async Task Checkout_WhenDueDateIsNotSentInUtc_StoresUtc(int offsetHours, string suffix)
    {
        var email = $"due.date.{offsetHours}@integration.test";
        await _fixture.RegisterAsync("Due Date User", email, "Password123!");

        using var adminClient = await _fixture.CreateClientAsync(
            IntegrationTestFixture.AdminEmail,
            IntegrationTestFixture.AdminPassword);
        using var client = await _fixture.CreateClientAsync(email, "Password123!");
        var equipmentId = await _fixture.CreateEquipmentAsync(adminClient, "Due Date Laptop", $"DUE-{Guid.NewGuid():N}");
        var expected = DateTime.UtcNow.Date.AddDays(7).AddHours(10);

        var response = await client.PostAsJsonAsync(
            $"/api/equipment/{equipmentId}/checkout",
            new { dueAt = expected.AddHours(offsetHours).ToString("s") + suffix });

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var scope = _fixture.Factory.Services.CreateScope();
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var checkout = await dbContext.Checkouts.SingleAsync(item => item.EquipmentId == equipmentId);

        Assert.Equal(expected, checkout.DueAt);
    }
}
