# API Definition

## POST
- POST /playbook => multipart -> 201 CREATED
```bash
curl -i -X POST "http://localhost:3000/playbook" \
  -F "file=@./sample.pdf;type=application/pdf"
```

## PATCH

- PATCH /playbook => JSON Array (upsert by `clause_id`) -> 201 CREATED
```bash
curl -i -X PATCH "http://localhost:3000/playbook" \
  -H "Content-Type: application/json" \
  --data-binary '[
    {
      "clause_id": "Clause 9",
      "name": "Data Return Timeline",
      "positions": {
        "preferred": "Return all requested data within 10 business days.",
        "fallback_1": "Return all requested data within 20 business days.",
        "fallback_2": "Return all requested data within 30 business days."
      },
      "red_line": "Reject any clause allowing indefinite retention after termination.",
      "escalation_trigger": "Escalate if retention period exceeds 30 business days.",
      "always_escalate": true,
      "keywords": [
        "data return",
        "retention"
      ],
      "negotiation_history": [],
      "meta": {
        "version": 1,
        "approved_by": "legal",
        "pending_evolve": true
      }
    }
  ]'
```

Rules:
- Request body must be a JSON array.
- Every array entry must be a JSON object.
- Every array entry must include string field `clause_id`.
- Entry structure must match existing playbook entry structure.
- Existing `clause_id` values are updated in place; new `clause_id` values are appended.
- Any other JSON format returns `400 Bad Request`.

## GET
- GET /question => String -> 200 OK (String)
```bash
curl -i -G "http://localhost:3000/question" \
  --data-urlencode "q=What does the playbook say about incident escalation?"
```

- GET /playbook/history => JSON -> 200 OK
```bash
curl -i -X GET "http://localhost:3000/playbook/history"
```

## Docs
- GET /swagger-ui/ => Swagger UI
```bash
curl -i -X GET "http://localhost:3000/swagger-ui/"
```

- GET /api-doc/openapi.json => OpenAPI JSON
```bash
curl -i -X GET "http://localhost:3000/api-doc/openapi.json"
```
