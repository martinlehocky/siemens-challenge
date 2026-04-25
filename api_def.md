# API Defintion

## POST
- POST /playbook => multipart -> 201 CREATED
```bash
curl -i -X POST "http://localhost:3000/playbook" \
  -F "file=@./sample.pdf;type=application/pdf"
```

## PATCH

- PATCH /playbook => String -> 201 CREATED
```bash
curl -i -X PATCH "http://localhost:3000/playbook" \
  -H "Content-Type: text/plain" \
  --data-binary "Additional playbook content"
```

## GET
- GET /question => String -> 200 OK (String)
```bash
curl -i -G "http://localhost:3000/question" \
  --data-urlencode "q=What does the playbook say about incident escalation?"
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
