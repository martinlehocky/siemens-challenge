## Why

Lawyers need to see how negotiated NDAs deviate from the latest approved playbook positions. Today Livebook can ingest playbooks and collect negotiation history, but it does not review a batch of actual contracts against the current playbook in a tabular way.

## What Changes

- Add a Tabular Review flow for lawyer and business batch upload of negotiated NDA files
- Compare uploaded contract clauses against the current `playbook/playbook.json` snapshot
- Classify each matched clause outcome as `preferred`, `fallback_1`, `fallback_2`, or `red_line_breached`
- Show deviation metrics and clause evidence in a dedicated UI tab
- Escalate business-uploaded reviews with deviations to Legal Counsel
- Feed selected/high-confidence lawyer-approved review insights into existing `negotiation_history`, then use existing Evolve suggestion approval flow

## Capabilities

### New Capabilities
- `tabular-review-upload`: Lawyers and business users can upload multiple negotiated contracts in one review session
- `tabular-review-analysis`: System maps contract text to known playbook clauses and scores deviation
- `tabular-review-dashboard`: Lawyers and business users can filter and inspect review rows and evidence
- `tabular-review-evolve-insights`: Lawyers can turn review insights into Evolve suggestions without auto-changing the playbook

## Impact

- Backend: new tabular review routes and JSON persistence
- Data model: new `tabular_reviews.json` session store
- Frontend: new `Tabular Review` tab for lawyers and business users
- Existing Evolve approval remains the only way to apply playbook changes
