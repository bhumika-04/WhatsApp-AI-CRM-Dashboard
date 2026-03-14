# WhatsApp CRM WhatsApp AI Automation - Implementation Guide

## Complete Step-by-Step Setup

---

## Phase 1: Database Setup (15 minutes)

### Step 1.1: Install SQL Server
- Download SQL Server 2019 or later
- Install with Windows Authentication
- Install SQL Server Management Studio (SSMS)

### Step 1.2: Create Database
1. Open SSMS
2. Connect to your SQL Server instance
3. Open the file: `database/scripts/00-FRESH-DATABASE-SETUP.sql`
4. Execute the script (F5)

**Expected Output:**
```
✅ Dropped existing WhatsApp CRM database
✅ Created table: Users
✅ Created table: Teams
...
✅ Inserted 19 users (2 HODs + 4 Managers + 13 CRRs)
✅ Database setup complete!
```

### Step 1.3: Verify Database
```sql
USE WhatsApp CRM;
SELECT * FROM Users;
SELECT * FROM WhatsAppSessions;
SELECT * FROM AiPrompts;
```

**Expected:**
- 19 users with roles (HOD, Manager, CRR)
- 2 demo WhatsApp sessions
- 5 AI prompts (router + 4 specialists)

---

## Phase 2: Backend Setup (20 minutes)

### Step 2.1: Install .NET 8.0 SDK
1. Download from https://dotnet.microsoft.com/download/dotnet/8.0
2. Install and verify:
```bash
dotnet --version
# Should output: 8.0.x
```

### Step 2.2: Restore Dependencies
```bash
cd backend
dotnet restore
```

**Expected Output:**
```
Restored WhatsAppCRM.csproj (in X ms).
```

### Step 2.3: Configure Connection String

Edit `backend/appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=WhatsApp CRM;Trusted_Connection=True;TrustServerCertificate=True;MultipleActiveResultSets=true"
  }
}
```

**Connection String Options:**

**Windows Authentication (Recommended):**
```
Server=localhost;Database=WhatsApp CRM;Trusted_Connection=True;TrustServerCertificate=True;
```

**SQL Authentication:**
```
Server=localhost;Database=WhatsApp CRM;User Id=sa;Password=YourPassword;TrustServerCertificate=True;
```

### Step 2.4: Configure OpenAI API Key

Edit `backend/appsettings.json`:

```json
{
  "OpenAI": {
    "ApiKey": "sk-proj-your-actual-openai-key-here",
    "Model": "gpt-4o-mini"
  }
}
```

**Get OpenAI Key:**
1. Go to https://platform.openai.com/api-keys
2. Create new secret key
3. Copy and paste into config

### Step 2.5: Test Run
```bash
dotnet run
```

**Expected Output:**
```
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: https://localhost:5001
info: Microsoft.Hosting.Lifetime[14]
      Now listening on: http://localhost:5000
```

### Step 2.6: Verify API
Open browser: `https://localhost:5001`

You should see Swagger UI with all endpoints.

**Test Health Check:**
```bash
curl https://localhost:5001/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-17T10:30:00Z",
  "application": "WhatsApp CRM WhatsApp AI Automation"
}
```

---

## Phase 3: WhatsApp Provider Setup

### Option A: Interakt Setup

#### Step 3.1: Get Interakt Credentials
1. Log in to https://app.interakt.ai
2. Go to Settings → API
3. Copy your API Key

#### Step 3.2: Add WhatsApp Number via API
```bash
POST https://localhost:5001/api/whatsappsessions
Content-Type: application/json

{
  "provider": "Interakt",
  "phoneNumber": "+916262185369",
  "displayName": "WhatsApp CRM Support",
  "assignedUserId": 2,
  "interaktApiKey": "your-interakt-api-key-here",
  "autoReplyEnabled": true
}
```

#### Step 3.3: Configure Webhook in Interakt
1. Go to Interakt Dashboard → Settings → Webhooks
2. Add webhook URL: `https://your-domain.com/api/webhook/interakt`
3. Enable "Incoming Messages" event
4. Save

---

### Option B: Meta (WhatsApp Cloud API) Setup

#### Step 3.1: Get Meta Credentials
1. Go to https://developers.facebook.com/
2. Create app → Business → WhatsApp
3. Get:
   - Phone Number ID
   - Access Token
   - App Secret

#### Step 3.2: Add WhatsApp Number via API
```bash
POST https://localhost:5001/api/whatsappsessions
Content-Type: application/json

{
  "provider": "Meta",
  "phoneNumber": "+919691139880",
  "displayName": "WhatsApp CRM Manager",
  "assignedUserId": 1,
  "metaPhoneNumberId": "your-phone-number-id",
  "metaAccessToken": "your-access-token",
  "autoReplyEnabled": true
}
```

#### Step 3.3: Configure Webhook in Meta
1. Go to Meta App Dashboard → WhatsApp → Configuration
2. Set Callback URL: `https://your-domain.com/api/webhook/meta`
3. Verify Token: `your_webhook_verify_token`
4. Subscribe to: `messages`
5. Click "Verify and Save"

---

## Phase 4: Testing the System

### Test 1: Database Connection
```bash
GET https://localhost:5001/api/users
```

**Expected:** List of 19 users

### Test 2: WhatsApp Sessions
```bash
GET https://localhost:5001/api/whatsappsessions
```

**Expected:** List of configured sessions

### Test 3: AI Prompts
```sql
SELECT * FROM AiPrompts WHERE IsActive = 1;
```

**Expected:** 5 active prompts

### Test 4: Send Test Message
Send a WhatsApp message to your configured business number.

**Check Webhook Log:**
```sql
SELECT TOP 10 * FROM WebhookLogs ORDER BY ReceivedAt DESC;
```

**Check Conversations:**
```bash
GET https://localhost:5001/api/conversations
```

**Check Messages:**
```bash
GET https://localhost:5001/api/messages/conversation/{conversationId}
```

---

## Phase 5: User Account Setup

### Step 5.1: Update User Passwords

All users have placeholder passwords. Update them:

```sql
-- Example: Update Bhumika's password
UPDATE Users
SET PasswordHash = '$2a$10$actualBCryptHashHere'
WHERE Email = 'admin@example.com';
```

**Generate BCrypt Hash:**
```csharp
// Use this C# code or online tool
var hash = BCrypt.Net.BCrypt.HashPassword("YourPassword123");
```

**Or use API:**
```bash
PUT https://localhost:5001/api/users/1
Content-Type: application/json

{
  "password": "NewPassword123"
}
```

### Step 5.2: Test Login
```bash
POST https://localhost:5001/api/users/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "YourPassword123"
}
```

**Expected Response:**
```json
{
  "success": true,
  "token": "temp_token_1",
  "user": {
    "id": 1,
    "fullName": "Bhumika",
    "email": "admin@example.com",
    "role": "HOD"
  }
}
```

---

## Phase 6: Configure AI Behavior

### AI Flow Overview
```
1. Customer Message
   ↓
2. Router Prompt (determines intent)
   ↓
3. Specialist Prompt (generates response)
   ↓
4. Confidence Check
   ↓
5. Send Reply OR Escalate
```

### Update AI Prompts (Optional)

**Router Prompt:**
```sql
UPDATE AiPrompts
SET SystemPrompt = 'Your custom router prompt...'
WHERE PromptKey = 'router';
```

**General Query Specialist:**
```sql
UPDATE AiPrompts
SET SystemPrompt = 'Your custom specialist prompt...'
WHERE PromptKey = 'general_query';
```

**Test AI Response:**
Send a test message and check:
1. `Messages` table for AI response
2. Check `IsAiGenerated = 1`
3. Check `Intent` and `Confidence` fields

---

## Phase 7: Production Deployment

### Step 7.1: Publish Application
```bash
cd backend
dotnet publish -c Release -o ./publish
```

### Step 7.2: Deploy to IIS (Windows Server)

1. **Install IIS:**
   - Server Manager → Add Roles → Web Server (IIS)
   - Install ASP.NET Core Hosting Bundle

2. **Create Application Pool:**
   - IIS Manager → Application Pools → Add
   - Name: `WhatsAppCRM`
   - .NET CLR: No Managed Code

3. **Create Website:**
   - IIS Manager → Sites → Add Website
   - Name: `WhatsAppCRM`
   - Physical Path: `C:\inetpub\WhatsAppCRM\publish`
   - Binding: HTTPS, Port 443

4. **Configure SSL:**
   - Install SSL certificate
   - Bind to website

5. **Set Environment:**
   - Application Pool → Advanced Settings
   - Environment Variables: `ASPNETCORE_ENVIRONMENT=Production`

### Step 7.3: Production Configuration

Create `appsettings.Production.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=PROD_SERVER;Database=WhatsApp CRM;User Id=your_db_user;Password=***;"
  },
  "OpenAI": {
    "ApiKey": "sk-prod-***",
    "Model": "gpt-4o-mini"
  },
  "Webhook": {
    "InteraktSecret": "prod_secret",
    "MetaAppSecret": "prod_secret"
  },
  "Logging": {
    "LogLevel": {
      "Default": "Warning",
      "Microsoft.AspNetCore": "Error"
    }
  }
}
```

### Step 7.4: Update Provider Webhooks

Update Interakt/Meta webhook URLs to production:
- Interakt: `https://your-domain.com/api/webhook/interakt`
- Meta: `https://your-domain.com/api/webhook/meta`

---

## Phase 8: Monitoring & Maintenance

### Daily Checks

**1. Webhook Health:**
```sql
SELECT
    Provider,
    COUNT(*) as Total,
    SUM(CASE WHEN ProcessedSuccessfully = 1 THEN 1 ELSE 0 END) as Success,
    SUM(CASE WHEN ProcessedSuccessfully = 0 THEN 1 ELSE 0 END) as Failed
FROM WebhookLogs
WHERE CAST(ReceivedAt AS DATE) = CAST(GETUTCDATE() AS DATE)
GROUP BY Provider;
```

**2. AI Performance:**
```sql
SELECT
    COUNT(*) as TotalMessages,
    SUM(CASE WHEN IsAiGenerated = 1 THEN 1 ELSE 0 END) as AiReplies,
    AVG(Confidence) as AvgConfidence
FROM Messages
WHERE CAST(CreatedAt AS DATE) = CAST(GETUTCDATE() AS DATE);
```

**3. Escalation Stats:**
```sql
SELECT
    Status,
    COUNT(*) as Count
FROM Escalations
WHERE CAST(EscalatedAt AS DATE) = CAST(GETUTCDATE() AS DATE)
GROUP BY Status;
```

### Weekly Maintenance

1. **Clean Old Webhook Logs:**
```sql
DELETE FROM WebhookLogs
WHERE ReceivedAt < DATEADD(day, -30, GETUTCDATE());
```

2. **Review AI Prompts:**
   - Check if prompts need updating based on common queries
   - Update specialist prompts for better responses

3. **User Access Audit:**
```sql
SELECT Role, COUNT(*) as Count, SUM(CASE WHEN IsActive = 1 THEN 1 ELSE 0 END) as Active
FROM Users
GROUP BY Role;
```

---

## Troubleshooting

### Issue: Webhooks not receiving messages

**Check:**
1. Provider webhook URL is correct
2. SSL certificate is valid
3. Server firewall allows incoming HTTPS
4. Check `WebhookLogs` for errors

**Fix:**
```sql
SELECT TOP 10 * FROM WebhookLogs
WHERE ProcessedSuccessfully = 0
ORDER BY ReceivedAt DESC;
```

### Issue: AI not responding

**Check:**
1. `AutoReplyEnabled` on session
2. OpenAI API key is valid
3. AI prompts are active

**Fix:**
```sql
-- Enable auto-reply
UPDATE WhatsAppSessions
SET AutoReplyEnabled = 1
WHERE Id = [session_id];

-- Check active prompts
SELECT * FROM AiPrompts WHERE IsActive = 1;
```

### Issue: Messages not sending

**Check:**
1. Provider credentials (API keys, tokens)
2. Session `IsConnected` status
3. Provider API limits

**Fix:**
```sql
-- Update provider credentials
UPDATE WhatsAppSessions
SET InteraktApiKey = 'new-key'
WHERE Id = [session_id];
```

---

## Next Steps

1. **Frontend Development:**
   - Build React/Angular dashboard
   - Implement real-time conversation view
   - Add escalation management UI

2. **Advanced Features:**
   - JWT authentication implementation
   - Real-time notifications (SignalR)
   - Advanced reporting with charts
   - Template message scheduling
   - Campaign management

3. **Scaling:**
   - Load balancing
   - Redis caching
   - Message queue (RabbitMQ)
   - Database replication

---

## Support Resources

- **Documentation:** This guide
- **API Reference:** Swagger UI at `/`
- **Database Schema:** `database/scripts/00-FRESH-DATABASE-SETUP.sql`
- **Code Repository:** [Your repo URL]

---

**Implementation Complete! 🎉**
