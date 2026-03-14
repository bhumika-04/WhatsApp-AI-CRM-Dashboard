using Microsoft.AspNetCore.Mvc;
using WhatsAppCRM.Repositories;
using WhatsAppCRM.Models.DTOs;
using WhatsAppCRM.Models.Entities;
using BCrypt.Net;

namespace WhatsAppCRM.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly UserRepository _userRepo;
    private readonly TeamRepository _teamRepo;
    private readonly ILogger<UsersController> _logger;

    public UsersController(UserRepository userRepo, TeamRepository teamRepo, ILogger<UsersController> logger)
    {
        _userRepo = userRepo;
        _teamRepo = teamRepo;
        _logger = logger;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] bool? isActive = null, [FromQuery] string? role = null)
    {
        var users = await _userRepo.GetAllAsync(isActive, role);
        var dtos = users.Select(u => new UserDTO
        {
            Id = u.Id,
            FullName = u.FullName,
            Email = u.Email,
            Phone = u.Phone,
            Role = u.Role,
            IsActive = u.IsActive,
            CreatedAt = u.CreatedAt
        }).ToList();

        return Ok(dtos);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { error = "User not found" });
        }

        return Ok(new UserDTO
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email,
            Phone = user.Phone,
            Role = user.Role,
            IsActive = user.IsActive,
            CreatedAt = user.CreatedAt
        });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateUserRequest request)
    {
        if (string.IsNullOrEmpty(request.Email) || string.IsNullOrEmpty(request.Password))
        {
            return BadRequest(new { error = "Email and password are required" });
        }

        if (await _userRepo.EmailExistsAsync(request.Email))
        {
            return BadRequest(new { error = "Email already exists" });
        }

        var user = new User
        {
            FullName = request.FullName,
            Email = request.Email,
            Phone = string.Empty,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password),
            Role = request.Role,
            IsActive = request.IsActive,
            CreatedAt = DateTime.UtcNow,
            UpdatedAt = DateTime.UtcNow
        };

        user.Id = await _userRepo.CreateAsync(user);

        _logger.LogInformation("✓ User created: {UserName} ({Email}) with role {Role}",
            user.FullName, user.Email, user.Role);

        return Ok(new { success = true, userId = user.Id });
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateUserRequest request)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { error = "User not found" });
        }

        if (request.FullName != null) user.FullName = request.FullName;
        if (request.Email != null)
        {
            if (await _userRepo.EmailExistsAsync(request.Email, id))
            {
                return BadRequest(new { error = "Email already exists" });
            }
            user.Email = request.Email;
        }
        if (request.Phone != null) user.Phone = request.Phone;
        if (request.Password != null) user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.Password);
        if (request.Role != null) user.Role = request.Role;
        if (request.IsActive.HasValue) user.IsActive = request.IsActive.Value;

        user.UpdatedAt = DateTime.UtcNow;

        var result = await _userRepo.UpdateAsync(user);
        if (!result)
        {
            return BadRequest(new { error = "Failed to update user" });
        }

        _logger.LogInformation("✓ User updated: {UserName} ({Email})", user.FullName, user.Email);

        return Ok(new { success = true });
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(int id)
    {
        var user = await _userRepo.GetByIdAsync(id);
        var result = await _userRepo.DeleteAsync(id);
        if (!result)
        {
            return NotFound(new { error = "User not found" });
        }

        _logger.LogInformation("✓ User deleted: {UserName} ({Email})",
            user?.FullName ?? "Unknown", user?.Email ?? "Unknown");

        return Ok(new { success = true });
    }


    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var user = await _userRepo.GetByEmailAsync(request.Email);
        if (user == null || !BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
        {
            _logger.LogWarning("⚠ Failed login attempt for email: {Email}", request.Email);
            return Unauthorized(new LoginResponse
            {
                Success = false,
                ErrorMessage = "Invalid credentials"
            });
        }

        if (!user.IsActive)
        {
            _logger.LogWarning("⚠ Login attempt for inactive account: {Email}", request.Email);
            return Unauthorized(new LoginResponse
            {
                Success = false,
                ErrorMessage = "Account is inactive"
            });
        }

        _logger.LogInformation("✓ User logged in: {UserName} ({Email})", user.FullName, user.Email);

        // TODO: Generate JWT token
        return Ok(new LoginResponse
        {
            Success = true,
            Token = "temp_token_" + user.Id, // Replace with actual JWT
            User = new UserDTO
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                Role = user.Role,
                IsActive = user.IsActive,
                CreatedAt = user.CreatedAt
            }
        });
    }

    [HttpPost("{id}/change-password")]
    public async Task<IActionResult> ChangePassword(int id, [FromBody] ChangePasswordRequest request)
    {
        var user = await _userRepo.GetByIdAsync(id);
        if (user == null)
        {
            return NotFound(new { error = "User not found" });
        }

        // Verify current password
        if (!BCrypt.Net.BCrypt.Verify(request.CurrentPassword, user.PasswordHash))
        {
            _logger.LogWarning("⚠ Failed password change attempt for user: {Email}", user.Email);
            return BadRequest(new { error = "Current password is incorrect" });
        }

        // Update password
        user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(request.NewPassword);
        user.UpdatedAt = DateTime.UtcNow;

        var result = await _userRepo.UpdateAsync(user);
        if (!result)
        {
            return BadRequest(new { error = "Failed to update password" });
        }

        _logger.LogInformation("✓ Password changed for user: {UserName} ({Email})", user.FullName, user.Email);

        return Ok(new { success = true });
    }
}
