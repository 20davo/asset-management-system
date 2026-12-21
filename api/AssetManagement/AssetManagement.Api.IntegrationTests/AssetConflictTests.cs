using System.Security.Claims;
using AssetManagement.Api.Constants;
using AssetManagement.Api.Data;
using AssetManagement.Api.Dtos;
using AssetManagement.Api.Models;
using AssetManagement.Api.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace AssetManagement.Api.IntegrationTests;

[Collection("Integration")]
public class AssetConflictTests
{
    private readonly IntegrationTestFixture _fixture;

    public AssetConflictTests(IntegrationTestFixture fixture)
    {
        _fixture = fixture;
    }

    [Fact]
    public async Task Delete_WhenAssetIsCheckedOutMeanwhile_KeepsAssetAndCheckout()
    {
        var equipmentId = await AddEquipmentAsync();
        var userId = await AddUserAsync(UserRoles.User);

        var (earlier, later) = await RunOverlappingAsync(
            earlier: services => CheckoutAsync(services, equipmentId, userId),
            later: services => Equipment(services).DeleteAsync(equipmentId));

        Assert.Equal(ServiceResultStatus.Success, earlier.Status);
        Assert.Equal(ServiceResultStatus.Conflict, later.Status);
        await AssertCheckedOutAsync(equipmentId);
    }

    [Fact]
    public async Task MarkMaintenance_WhenAssetIsCheckedOutMeanwhile_KeepsCheckedOutStatus()
    {
        var equipmentId = await AddEquipmentAsync();
        var userId = await AddUserAsync(UserRoles.User);
        var adminId = await AddUserAsync(UserRoles.Admin);

        var (earlier, later) = await RunOverlappingAsync(
            earlier: services => CheckoutAsync(services, equipmentId, userId),
            later: services => Equipment(services).MarkMaintenanceAsync(equipmentId, SignedIn(adminId, UserRoles.Admin)));

        Assert.Equal(ServiceResultStatus.Success, earlier.Status);
        Assert.Equal(ServiceResultStatus.Conflict, later.Status);
        await AssertCheckedOutAsync(equipmentId);
    }

    [Fact]
    public async Task Return_WhenAssetIsReturnedMeanwhile_KeepsFirstNote()
    {
        var equipmentId = await AddEquipmentAsync();
        var userId = await AddUserAsync(UserRoles.User);

        await InScopeAsync(services => CheckoutAsync(services, equipmentId, userId));

        var (earlier, later) = await RunOverlappingAsync(
            earlier: services => ReturnAsync(services, equipmentId, userId, "First note"),
            later: services => ReturnAsync(services, equipmentId, userId, "Second note"));

        Assert.Equal(ServiceResultStatus.Success, earlier.Status);
        Assert.Equal(ServiceResultStatus.Conflict, later.Status);

        var note = await InScopeAsync(services => Database(services).Checkouts
            .Where(checkout => checkout.EquipmentId == equipmentId)
            .Select(checkout => checkout.Note)
            .SingleAsync());

        Assert.Equal("First note", note);
    }

    [Fact]
    public async Task DeleteUser_WhenUserReceivesAssetMeanwhile_KeepsUserAndCheckout()
    {
        var equipmentId = await AddEquipmentAsync();
        var userId = await AddUserAsync(UserRoles.User);
        var adminId = await AddUserAsync(UserRoles.Admin);

        var (earlier, later) = await RunOverlappingAsync(
            earlier: services => CheckoutAsync(services, equipmentId, userId),
            later: services => services.GetRequiredService<IUserManagementService>()
                .DeleteAsync(userId, SignedIn(adminId, UserRoles.Admin)));

        Assert.Equal(ServiceResultStatus.Success, earlier.Status);
        Assert.Equal(ServiceResultStatus.Conflict, later.Status);
        Assert.True(await InScopeAsync(services => Database(services).Users.AnyAsync(user => user.Id == userId)));
        await AssertCheckedOutAsync(equipmentId);
    }

    // Runs the earlier action when the later one has finished its checks and is about to save.
    private async Task<(ServiceResult Earlier, ServiceResult Later)> RunOverlappingAsync(
        Func<IServiceProvider, Task<ServiceResult>> earlier,
        Func<IServiceProvider, Task<ServiceResult>> later)
    {
        ServiceResult? earlierResult = null;

        var laterResult = await InScopeAsync(services =>
        {
            Database(services).SavingChanges += (_, _) =>
                earlierResult ??= Task.Run(() => InScopeAsync(earlier)).GetAwaiter().GetResult();

            return later(services);
        });

        return (earlierResult!, laterResult);
    }

    private async Task<T> InScopeAsync<T>(Func<IServiceProvider, Task<T>> action)
    {
        using var scope = _fixture.Factory.Services.CreateScope();

        return await action(scope.ServiceProvider);
    }

    private Task<int> AddEquipmentAsync()
    {
        return InScopeAsync(async services =>
        {
            var equipment = new Equipment
            {
                Name = "Conflict Laptop",
                Category = "Integration",
                SerialNumber = $"CONFLICT-{Guid.NewGuid():N}"
            };

            Database(services).Equipments.Add(equipment);
            await Database(services).SaveChangesAsync();

            return equipment.Id;
        });
    }

    private Task<int> AddUserAsync(string role)
    {
        return InScopeAsync(async services =>
        {
            var user = new User
            {
                Name = "Conflict User",
                Email = $"{Guid.NewGuid():N}@integration.test",
                PasswordHash = "unused",
                Role = role
            };

            Database(services).Users.Add(user);
            await Database(services).SaveChangesAsync();

            return user.Id;
        });
    }

    private async Task AssertCheckedOutAsync(int equipmentId)
    {
        var equipment = await InScopeAsync(services => Database(services).Equipments
            .Include(candidate => candidate.Checkouts)
            .SingleAsync(candidate => candidate.Id == equipmentId));

        Assert.Equal(EquipmentStatus.CheckedOut, equipment.Status);
        Assert.Single(equipment.Checkouts, checkout => checkout.ReturnedAt == null);
    }

    private static AppDbContext Database(IServiceProvider services)
    {
        return services.GetRequiredService<AppDbContext>();
    }

    private static IEquipmentService Equipment(IServiceProvider services)
    {
        return services.GetRequiredService<IEquipmentService>();
    }

    private static Task<ServiceResult> CheckoutAsync(IServiceProvider services, int equipmentId, int userId)
    {
        return Equipment(services).CheckoutAsync(
            equipmentId,
            new CreateCheckoutDto { DueAt = DateTime.UtcNow.AddDays(7) },
            SignedIn(userId, UserRoles.User));
    }

    private static Task<ServiceResult> ReturnAsync(IServiceProvider services, int equipmentId, int userId, string note)
    {
        return Equipment(services).ReturnAsync(
            equipmentId,
            new ReturnCheckoutDto { Note = note },
            SignedIn(userId, UserRoles.User));
    }

    private static ClaimsPrincipal SignedIn(int userId, string role)
    {
        return new ClaimsPrincipal(new ClaimsIdentity(
        [
            new Claim(ClaimTypes.NameIdentifier, userId.ToString()),
            new Claim(ClaimTypes.Role, role)
        ]));
    }
}
