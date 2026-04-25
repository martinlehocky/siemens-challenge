## ADDED Requirements

### Requirement: Continuous background email processing
The system SHALL run a background task that continuously monitors for new inbound emails and triggers processing without any manual trigger. As soon as an email arrives at the ingest endpoint, processing begins.

#### Scenario: Email arrives and is processed automatically
- **WHEN** an email is delivered to the ingest webhook
- **THEN** the system processes it immediately without requiring any manual action

#### Scenario: Background task survives server restart
- **WHEN** the backend server restarts
- **THEN** the background email processing loop resumes automatically on startup
