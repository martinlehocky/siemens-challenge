## ADDED Requirements

### Requirement: Evolve suggestion review in dashboard
The system SHALL display pending Evolve suggestions for each clause in the dashboard. The lawyer SHALL be able to approve, edit, or reject each suggestion without leaving the dashboard. Nothing in the playbook changes until the lawyer explicitly approves.

#### Scenario: Approve suggestion
- **WHEN** a lawyer clicks Approve on an Evolve suggestion
- **THEN** the relevant clause fields are updated, `meta.version` increments, `meta.pending_evolve` is set to `false`, and the clause status updates to `ok`

#### Scenario: Reject suggestion
- **WHEN** a lawyer clicks Reject on an Evolve suggestion
- **THEN** the suggestion is archived, `meta.pending_evolve` is set to `false`, and the clause status updates to `ok`

#### Scenario: Edit before approve
- **WHEN** a lawyer modifies the suggested change before approving
- **THEN** the edited version is applied, not the original suggestion
