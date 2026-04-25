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

Run the Rust backend from `../../backend` on port `3020` before calling the real Ask API.
For now this add-in does not require backend changes: Ask uses the existing `GET /question`
endpoint, while Verify and Evolve use local demo data/state.

To sync the manifest and run backend plus add-in server together:

```bash
npm run live
```

To diagnose why Word does not show the add-in:

```bash
npm run doctor
```

If `doctor` passes but Word still hides the add-in, close Word and clear the
Word add-in caches:

```bash
npm run reset-word-cache
npm run sideload
```

## Word Sideloading

```bash
npm run sideload
npm run dev
```

`npm run sideload` syncs the current `manifest.xml` into Word's Mac `wef`
folder and removes older Livebook manifest copies with the same add-in ID.
Restart Word after running it, then open Insert > Add-ins > My Add-ins > Livebook.

The add-in manifest points to `https://localhost:3001/taskpane.html`.

## Configuration

- `LIVEBOOK_BACKEND_URL`: backend URL for the dev proxy. Defaults to `http://127.0.0.1:3020`.
- `VITE_LIVEBOOK_API_URL`: optional direct API base URL baked into the built taskpane. Usually leave this empty for Word dev mode so `/api/*` goes through the local HTTPS proxy.
