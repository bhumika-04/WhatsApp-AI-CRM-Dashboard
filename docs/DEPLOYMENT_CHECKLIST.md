# Deployment Checklist - WhatsApp CRM WhatsApp AI Automation

Use this checklist to ensure a smooth deployment to production.

---

## Pre-Deployment Checklist

### 1. Database Preparation

- [ ] SQL Server installed and running
- [ ] Database `WhatsApp CRM` created via setup script
- [ ] All 12 tables created successfully
- [ ] 19 users seeded
- [ ] 5 AI prompts seeded
- [ ] Database backup strategy in place
- [ ] Connection string tested
- [ ] Windows/SQL Authentication configured

**Verify:**
```sql
USE WhatsApp CRM;
SELECT 'Users' as Table, COUNT(*) as Count FROM Users
UNION ALL
SELECT 'AiPrompts', COUNT(*) FROM AiPrompts
UNION ALL
SELECT 'WhatsAppSessions', COUNT(*) FROM WhatsAppSessions;
```

---

### 2. Backend Configuration

- [ ] `.NET 8.0 SDK` installed
- [ ] `appsettings.Production.json` created
- [ ] Connection string configured (production server)
- [ ] OpenAI API key added
- [ ] Webhook secrets configured
- [ ] CORS settings reviewed
- [ ] Logging levels set appropriately
- [ ] Environment variables configured

**Test locally first:**
```bash
cd backend
dotnet restore
dotnet build
dotnet run
```

---

### 3. Security Configuration

- [ ] User passwords updated from placeholders
- [ ] BCrypt hashing verified
- [ ] Webhook signature validation enabled
- [ ] SSL certificate obtained and installed
- [ ] HTTPS enforced
- [ ] API keys stored securely (not in source control)
- [ ] Database credentials encrypted
- [ ] Firewall rules configured

**Update passwords:**
```sql
UPDATE Users
SET PasswordHash = '...' -- BCrypt hash
WHERE Id = 1;
```

---

### 4. WhatsApp Provider Setup

#### Interakt
- [ ] Account created/active
- [ ] API key obtained
- [ ] Webhook URL configured
- [ ] Incoming messages event enabled
- [ ] Test message sent and received
- [ ] Signature validation tested

#### Meta (WhatsApp Cloud API)
- [ ] App created in Meta Developer Console
- [ ] WhatsApp product added
- [ ] Phone number verified
- [ ] Access token generated
- [ ] Webhook URL configured
- [ ] Webhook verified
- [ ] Test message sent and received

---

### 5. OpenAI Configuration

- [ ] Account created
- [ ] Billing set up
- [ ] API key generated
- [ ] Usage limits reviewed
- [ ] Model selected (`gpt-4o-mini` recommended)
- [ ] Test API call successful
- [ ] Rate limits understood

**Test OpenAI:**
```bash
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer $OPENAI_API_KEY"
```

---

### 6. Application Testing

#### Local Testing
- [ ] Health check passes (`/health`)
- [ ] Swagger UI accessible
- [ ] User login works
- [ ] GET `/api/users` returns data
- [ ] GET `/api/whatsappsessions` works
- [ ] POST webhook endpoint tested
- [ ] AI response generated successfully

#### Integration Testing
- [ ] Webhook receives real messages
- [ ] AI classifies intent correctly
- [ ] Specialist prompts generate responses
- [ ] Messages saved to database
- [ ] Conversations created automatically
- [ ] Escalations trigger correctly
- [ ] Manual messages send successfully

**Test webhook locally:**
```bash
POST https://localhost:5001/api/webhook/interakt
Content-Type: application/json

{
  "from": "+919876543210",
  "to": "+916262185369",
  "type": "text",
  "message": { "text": "Hello" }
}
```

---

## Deployment Steps

### 7. Server Preparation

- [ ] Windows Server 2019+ provisioned
- [ ] IIS installed and configured
- [ ] ASP.NET Core Hosting Bundle installed
- [ ] SQL Server installed (or connection to remote DB)
- [ ] SSL certificate installed
- [ ] Domain/subdomain configured
- [ ] DNS records updated
- [ ] Firewall rules (allow 80, 443)

**Verify IIS:**
- Application Pool: `.NET CLR Version = No Managed Code`
- Identity: `ApplicationPoolIdentity` or specific user
- Pipeline: `Integrated`

---

### 8. Application Deployment

- [ ] Code built in Release mode
  ```bash
  dotnet publish -c Release -o ./publish
  ```
- [ ] Files copied to server
  ```
  C:\inetpub\WhatsAppCRM\
  ```
- [ ] `appsettings.Production.json` in place
- [ ] IIS website created and configured
- [ ] Application pool assigned
- [ ] HTTPS binding configured
- [ ] Environment variable set: `ASPNETCORE_ENVIRONMENT=Production`

**IIS Configuration:**
```xml
<!-- web.config auto-generated -->
<aspNetCore processPath="dotnet"
            arguments=".\WhatsAppCRM.dll"
            stdoutLogEnabled="true"
            stdoutLogFile=".\logs\stdout" />
```

---

### 9. Production Testing

#### Smoke Tests
- [ ] Website loads (`https://your-domain.com`)
- [ ] Swagger accessible (if enabled)
- [ ] Health check responds: `GET /health`
- [ ] Database connection works

#### Functional Tests
- [ ] User login works
- [ ] WhatsApp sessions listed
- [ ] Webhook endpoint accessible from provider
- [ ] Test message received from WhatsApp
- [ ] AI response generated
- [ ] Message sent back to customer
- [ ] Conversation created in database
- [ ] Escalation created successfully

**Production smoke test:**
```bash
curl https://your-domain.com/health
curl https://your-domain.com/api/users
```

---

### 10. Provider Webhook Configuration

#### Update Interakt
- [ ] Webhook URL updated to production
  ```
  https://your-domain.com/api/webhook/interakt
  ```
- [ ] Test webhook sends successfully
- [ ] Check `WebhookLogs` table for entries

#### Update Meta
- [ ] Webhook URL updated to production
  ```
  https://your-domain.com/api/webhook/meta
  ```
- [ ] Verify token: `your_webhook_verify_token`
- [ ] Webhook verified successfully
- [ ] Test message received

---

### 11. Data Migration (if applicable)

- [ ] Existing users imported
- [ ] Existing teams migrated
- [ ] WhatsApp sessions configured
- [ ] Historical data imported (if needed)
- [ ] Data integrity verified

---

### 12. Monitoring Setup

- [ ] Application logs configured
  ```
  C:\inetpub\WhatsAppCRM\logs\
  ```
- [ ] Windows Event Viewer monitored
- [ ] Database monitoring enabled
- [ ] Webhook log monitoring
  ```sql
  SELECT TOP 100 * FROM WebhookLogs
  ORDER BY ReceivedAt DESC;
  ```
- [ ] Performance counters set up
- [ ] Alerting configured (email/SMS)

**Key Metrics to Monitor:**
- Webhook success rate (>99%)
- AI response rate (>80%)
- Average response time (<5s)
- Database connection pool
- CPU/Memory usage

---

### 13. Backup & Recovery

- [ ] Database backup configured
  - Daily full backup
  - Hourly transaction log backup
- [ ] Backup tested and verified
- [ ] Recovery procedures documented
- [ ] Backup retention policy defined (30 days)
- [ ] Off-site backup configured

**SQL Server Backup:**
```sql
BACKUP DATABASE [WhatsApp CRM]
TO DISK = 'C:\Backups\WhatsApp CRM_Full.bak'
WITH FORMAT, INIT, COMPRESSION;
```

---

### 14. Documentation

- [ ] Production URLs documented
- [ ] Database credentials stored securely
- [ ] API keys documented (securely)
- [ ] Webhook configuration documented
- [ ] Deployment procedure documented
- [ ] Rollback procedure defined
- [ ] Team trained on system

---

## Post-Deployment Checklist

### 15. Go-Live Verification

- [ ] Send test WhatsApp message to each number
- [ ] Verify AI response received
- [ ] Check conversation in database
- [ ] Test manual message sending
- [ ] Test escalation workflow
- [ ] Verify user login for all roles
- [ ] Test dashboard and reports

**End-to-End Test:**
1. Customer sends message
2. Webhook receives (check logs)
3. AI classifies intent
4. Specialist responds
5. Message sent to customer
6. Conversation tracked
7. All data in database

---

### 16. Performance Verification

- [ ] Response time <5 seconds
- [ ] No errors in logs
- [ ] Database queries optimized
- [ ] Webhook processing <2 seconds
- [ ] AI API calls <3 seconds
- [ ] Memory usage stable
- [ ] CPU usage acceptable

**Check Performance:**
```sql
-- Slow queries
SELECT TOP 10 * FROM WebhookLogs
WHERE ProcessedSuccessfully = 0
ORDER BY ReceivedAt DESC;

-- Response times
SELECT
    AVG(DATEDIFF(second, CreatedAt, DeliveredAt)) as AvgResponseTime
FROM Messages
WHERE Direction = 'outbound'
AND CAST(CreatedAt AS DATE) = CAST(GETUTCDATE() AS DATE);
```

---

### 17. Security Audit

- [ ] No credentials in source code
- [ ] All connections use HTTPS
- [ ] Database access restricted
- [ ] Webhook signatures validated
- [ ] SQL injection tested
- [ ] XSS vulnerabilities checked
- [ ] CORS properly configured
- [ ] Rate limiting considered

---

### 18. Operations Handover

- [ ] Operations team trained
- [ ] Support documentation provided
- [ ] Escalation contacts defined
- [ ] Monitoring dashboards shared
- [ ] On-call schedule established
- [ ] Runbook created

**Daily Operations:**
- Check webhook logs for errors
- Monitor AI response quality
- Review escalation stats
- Verify session health

**Weekly Tasks:**
- Clean old webhook logs
- Review AI prompts
- User access audit
- Performance review

---

## Rollback Plan

### If Issues Occur

1. **Identify Issue:**
   - Check logs (`WebhookLogs`, application logs)
   - Verify database connectivity
   - Test API endpoints

2. **Immediate Actions:**
   - Disable webhooks at provider
   - Stop IIS application pool
   - Notify team

3. **Rollback Steps:**
   - Restore previous application version
   - Rollback database if needed
   - Re-configure webhooks
   - Test thoroughly

4. **Communication:**
   - Notify stakeholders
   - Document issue
   - Plan fix

---

## Success Criteria

### System is "LIVE" when:

✅ All 40+ WhatsApp numbers configured
✅ Webhooks receiving messages (>99% success)
✅ AI responding correctly (>80% rate)
✅ Escalations working as designed
✅ No critical errors in logs
✅ All team members can login
✅ Dashboard showing real-time stats
✅ Backup and monitoring active

---

## Emergency Contacts

- **Technical Lead:** [Name, Phone, Email]
- **Database Admin:** [Name, Phone, Email]
- **WhatsApp Provider Support:** [Contact Info]
- **OpenAI Support:** support@openai.com
- **Server/Hosting Support:** [Contact Info]

---

## Sign-Off

| Role | Name | Signature | Date |
|------|------|-----------|------|
| Project Manager | | | |
| Tech Lead | | | |
| Database Admin | | | |
| Security Officer | | | |
| Operations Lead | | | |

---

**Deployment Complete! 🚀**

System is now LIVE and serving WhatsApp CRMs customers.
