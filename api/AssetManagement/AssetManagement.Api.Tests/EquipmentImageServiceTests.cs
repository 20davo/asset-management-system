using AssetManagement.Api.Dtos;
using AssetManagement.Api.Models;
using AssetManagement.Api.Services;
using Microsoft.AspNetCore.Http;

namespace AssetManagement.Api.Tests;

public class EquipmentImageServiceTests
{
    [Fact]
    public void GetImageFilePath_WithoutConfiguredUploadsPath_UsesWebRootUploads()
    {
        var environment = new TestWebHostEnvironment();
        var imageService = new EquipmentImageService(environment, TestSupport.CreateConfiguration());

        var filePath = imageService.GetImageFilePath("image.png");

        Assert.Equal(Path.Combine(environment.WebRootPath, "uploads", "equipment", "image.png"), filePath);
    }

    [Fact]
    public async Task ValidateImage_WithUppercaseExtension_AcceptsImage()
    {
        var imageService = new EquipmentImageService(new TestWebHostEnvironment(), TestSupport.CreateConfiguration());

        var result = await imageService.ValidateImageAsync(CreateImage("PHOTO.JPG", JpegBytes));

        Assert.Null(result);
    }

    [Fact]
    public async Task ValidateImage_WithEmptyFile_ReturnsInvalidFile()
    {
        var imageService = new EquipmentImageService(new TestWebHostEnvironment(), TestSupport.CreateConfiguration());

        var result = await imageService.ValidateImageAsync(CreateImage("photo.jpg", []));

        Assert.Equal("equipment.imageInvalidFile", result?.Code);
    }

    [Fact]
    public async Task UpdateEquipment_WhenSaveFails_KeepsOnlyPreviousImage()
    {
        await using var context = TestSupport.CreateDbContext();
        var imageService = new EquipmentImageService(new TestWebHostEnvironment(), TestSupport.CreateConfiguration());
        var previousImageUrl = await imageService.SaveImageAsync(CreateImage("previous.jpg", JpegBytes));
        var equipment = new Equipment
        {
            Name = "Laptop",
            Category = "Computers",
            SerialNumber = "SN-1",
            ImageUrl = previousImageUrl
        };

        context.Equipments.Add(equipment);
        await context.SaveChangesAsync();
        context.SavingChanges += (_, _) => throw new InvalidOperationException("Save failed.");

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new EquipmentService(context, imageService).UpdateAsync(equipment.Id, new UpdateEquipmentDto
            {
                Name = "Laptop",
                Category = "Computers",
                SerialNumber = "SN-1",
                Image = CreateImage("next.jpg", JpegBytes)
            }));

        var uploadDirectory = imageService.GetEquipmentUploadDirectory();
        var remainingFile = Assert.Single(Directory.GetFiles(uploadDirectory));

        Assert.Equal(Path.GetFileName(previousImageUrl), Path.GetFileName(remainingFile));

        Directory.Delete(uploadDirectory, recursive: true);
    }

    private static readonly byte[] JpegBytes = [0xFF, 0xD8, 0xFF, 0xE0];

    private static FormFile CreateImage(string fileName, byte[] content)
    {
        return new FormFile(new MemoryStream(content), 0, content.Length, "image", fileName)
        {
            Headers = new HeaderDictionary(),
            ContentType = "image/jpeg"
        };
    }
}
