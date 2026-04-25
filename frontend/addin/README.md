# Livebook Word Add-in

Word task pane add-in for the Siemens Livebook MVP.

## Development

```bash
npm install
npm run dev
```

Open the browser smoke test at:

```text
https://localhost:3001/taskpane.html?office=mock
```

Run the Rust backend from `../../backend` on port `3000` before calling the real Ask API.
For now this add-in does not require backend changes: Ask uses the existing `GET /question`
endpoint, while Verify and Evolve use local demo data/state.

## Word Sideloading

```bash
npm start
```

The add-in manifest is `manifest.xml` and points to `https://localhost:3001/taskpane.html`.

## Configuration

- `VITE_LIVEBOOK_API_URL`: optional API base URL. When omitted in dev, Vite proxies `/api/*` to `http://localhost:3000`.
