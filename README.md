# WhatsApp CRM WhatsApp AI Automation Platform

**Enterprise-grade WhatsApp orchestration system for WhatsApp CRMs**

## Overview

A centralized WhatsApp communication platform managing 40+ business numbers with AI-driven replies, hierarchical escalation (CRR → Manager → HOD → ADMIN), and complete conversation audit trail.

## Architecture

```
Customer → WhatsApp → BSP (Interakt/Meta) → Webhook → Backend → Database
                                                    ↓
                                              AI Router → Specialist Prompts
                                                    ↓
                                              Response/Escalation
```

## Tech Stack

- **Backend**: ASP.NET Core 8.0
- **Database**: SQL Server with Dapper
- **AI**: OpenAI GPT-4o-mini
- **WhatsApp Providers**: Interakt, Meta (WhatsApp Cloud API)
- **Authentication**: JWT + BCrypt

## Project Structure

```
WhatsApp CRMFashion/
├── backend/
│   ├── Controllers/          # API endpoints
│   ├── Services/             # Business logic
│   ├── AI/                   # AI router & OpenAI client
│   ├── Repositories/         # Dapper data access
│   ├── Models/
│   │   ├── Entities/         # Database models
│   │   └── DTOs/             # API contracts
│   ├── Security/             # Webhook validation
│   ├── Utilities/            # Helpers
│   ├── Program.cs
│   └── appsettings.json
├── database/
│   └── scripts/
│       └── 00-FRESH-DATABASE-SETUP.sql
└── docs/
```

## Getting Started

### Prerequisites

- .NET 8.0 SDK
- SQL Server 2019+
- OpenAI API Key
- Interakt/Meta WhatsApp API credentials

### 1. Database Setup

```sql
-- Run the database setup script
sqlcmd -S localhost -i database/scripts/00-FRESH-DATABASE-SETUP.sql
```

This creates:
- 19 users (2 HODs + 4 Managers + 13 CRRs)
- Teams structure
- AI prompts with WhatsApp CRMs brand knowledge
- Demo WhatsApp sessions

### 2. Configure Backend

Update `backend/appsettings.json`:

```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=YOUR_SERVER;Database=WhatsApp CRM;..."
  },
  "OpenAI": {
    "ApiKey": "sk-your-actual-openai-key",
    "Model": "gpt-4o-mini"
  }
}
```

### 3. Run the Application

```bash
cd backend
dotnet restore
dotnet run
```

API will be available at `https://localhost:5001`

Swagger UI: `https://localhost:5001`

## API Endpoints

### Webhooks
- `POST /api/webhook/interakt` - Interakt incoming messages
- `POST /api/webhook/meta` - Meta incoming messages
- `GET /api/webhook/meta` - Meta webhook verification

### Conversations
- `GET /api/conversations` - List all conversations
- `GET /api/conversations/{id}` - Get conversation details
- `POST /api/conversations/{id}/send-message` - Send manual message
- `PUT /api/conversations/{id}/status` - Update status
- `POST /api/conversations/{id}/close` - Mark as resolved

### Escalations
- `GET /api/escalations` - List all escalations
- `POST /api/escalations` - Create escalation
- `POST /api/escalations/{id}/resolve` - Resolve escalation

### WhatsApp Sessions
- `GET /api/whatsappsessions` - List all sessions
- `POST /api/whatsappsessions` - Add new WhatsApp number
- `PUT /api/whatsappsessions/{id}` - Update session
- `DELETE /api/whatsappsessions/{id}` - Remove session

### Users
- `GET /api/users` - List all users
- `POST /api/users` - Create user
- `POST /api/users/login` - User login
- `PUT /api/users/{id}` - Update user
- `DELETE /api/users/{id}` - Delete user

### Teams
- `GET /api/teams` - List all teams
- `GET /api/teams/{id}` - Team details
- `POST /api/teams` - Create team
- `POST /api/teams/{id}/members` - Add member
- `DELETE /api/teams/{teamId}/members/{userId}` - Remove member

### Reports
- `GET /api/reports/dashboard` - Dashboard statistics
- `GET /api/reports/conversation-trends` - Conversation trends
- `GET /api/reports/session-activity` - Session activity

## Key Features

### 1. Multi-Number Management
- Supports 40+ WhatsApp business numbers
- Provider-agnostic (Interakt + Meta)
- Per-session auto-reply control

### 2. AI-Powered Routing
- **Router Prompt**: Classifies intent (general, followup, order_status, payment_query)
- **Specialist Prompts**: Intent-specific responses with WhatsApp CRM brand knowledge
- Confidence scoring for escalation triggers

### 3. Hierarchical Escalation
```
CRR → Manager → HOD → ADMIN
```
- Automatic escalation on low confidence
- Manual escalation by users
- SLA-based escalation (configurable)

### 4. Conversation Identity
```
(SessionId + CustomerPhone) = Unique Conversation
```
- Same customer can message multiple business numbers
- Replies always from the correct number
- Complete message history per conversation

### 5. Resolution Workflow
- CRR/Manager/HOD/ADMIN can mark conversations as "Resolved"
- Status changes: `Open → Escalated → Closed`
- Messages remain immutable (audit trail)

## Configuration

### Adding a WhatsApp Number

```bash
POST /api/whatsappsessions
{
  "provider": "Interakt",
  "phoneNumber": "+916262185369",
  "displayName": "WhatsApp CRM Support",
  "assignedUserId": 2,
  "interaktApiKey": "your-api-key",
  "autoReplyEnabled": true
}
```

### Updating AI Prompts

AI prompts are stored in the `AiPrompts` table. Update via SQL:

```sql
UPDATE AiPrompts
SET SystemPrompt = 'Your updated prompt...'
WHERE PromptKey = 'general_query';
```

Prompts are cached for 10 minutes.

### Webhook Configuration

**Interakt Webhook URL:**
```
https://your-domain.com/api/webhook/interakt
```

**Meta Webhook URL:**
```
https://your-domain.com/api/webhook/meta
```

**Meta Verify Token:** `your_webhook_verify_token`

## Default Users

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | (set after setup) | HOD |
| manager@example.com | (set after setup) | Manager |
| crr@example.com | (set after setup) | CRR |

*Note: Passwords use BCrypt hashing*

## Security

- **Webhook Signature Validation**: HMAC-SHA256 for both providers
- **BCrypt Password Hashing**: Industry-standard password security
- **JWT Authentication**: Token-based API access (to be implemented)
- **SQL Injection Protection**: Parameterized queries via Dapper

## Database Schema

Key tables:
- `Users` - Team members (19 users)
- `Teams` - Team groupings
- `WhatsAppSessions` - Business phone numbers
- `Conversations` - Chat threads
- `Messages` - All messages (immutable)
- `Escalations` - Human intervention tracking
- `AiPrompts` - AI system prompts
- `WebhookLogs` - Audit trail

## Monitoring

### Health Check
```bash
GET /health
```

Returns:
```json
{
  "status": "healthy",
  "timestamp": "2026-01-17T10:30:00Z",
  "application": "WhatsApp CRM WhatsApp AI Automation"
}
```

### Webhook Logs
All webhook calls are logged in `WebhookLogs` table for debugging.

## Deployment

### IIS Deployment (Windows)

1. Publish the application:
```bash
dotnet publish -c Release -o ./publish
```

2. Create IIS Application Pool (.NET Core)
3. Point to `publish` folder
4. Set environment variables in IIS

### Environment Variables
- `ASPNETCORE_ENVIRONMENT=Production`
- Connection strings in `appsettings.Production.json`

## Troubleshooting

### Webhook Not Receiving Messages
1. Check `WebhookLogs` table for errors
2. Verify provider webhook URL configuration
3. Test webhook signature validation

### AI Not Responding
1. Verify OpenAI API key in `appsettings.json`
2. Check `AutoReplyEnabled` on WhatsApp session
3. Review AI prompt configuration

### Database Connection Issues
1. Verify SQL Server is running
2. Check connection string format
3. Ensure Windows Authentication or SQL Auth is configured

## License

Proprietary - WhatsApp CRMs

## Support

For technical support, contact: [Your contact info]

---

**Built with ❤️ for WhatsApp CRMs**
