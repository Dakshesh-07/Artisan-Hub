## ArtisanHub

AI-powered marketplace assistant for artisan sellers. It helps artisans craft a brand, manage products, and get intelligent guidance (pricing, photos, ideas, calendars) while buyers discover authentic handmade goods.


## Highlights

- Language-first onboarding with context-driven UI (`EN`/`HI`/`ES`).
- Smooth auth with demo-friendly Mock Login buttons (styled), plus Firebase Auth wiring.
- Artisan-first routing: authenticated users land on `'/artisan'` dashboard; global navigation hides in artisan mode.
- AI Assistant page with text chat (Gemini live or mock fallback) and an Image Analysis modal powered by Gemini Vision.
- Brand Studio split chats: separate Brand Name and Brand Story generators; story tuned to be expressive and vivid.
- Sales Snapshot cards with realistic mock metrics on Artisan Dashboard and Profile, including “Refresh Mock Data”.
- Clean, responsive UI with Lucide icons and Tailwind/PostCSS pipeline.


## Tech Stack

- Frontend: `React 19`, `Vite 7`, `React Router`, Context API, Lucide Icons.
- Styling: Tailwind CSS 4 + PostCSS + custom CSS modules.
- Data/Auth: Firebase (Auth, Firestore, Storage; Analytics guarded at runtime).
- AI: Google Generative Language API (Gemini) via browser key or secure Vertex proxy server,Vertex AI and Vision AI.
- Dev server proxy: Vite proxies `'/api'` → `http://localhost:8787`.


## Project Structure

```
src/
   App.jsx, main.jsx
   components/
      InitialAuth.jsx, LanguageSelector.jsx, Navigation.jsx, ...
   context/
      AuthContext.jsx, LanguageContext.jsx, CartContext.jsx, ProductContext.jsx
   hooks/
      useAuth.js, useLanguage.js, useCart.js, useProducts.js
   pages/
      Home.jsx, Profile.jsx, ArtisanDashboard.jsx, AIAssistant.jsx, Cart.jsx, Auth.jsx
   services/
      aiClient.js, visionClient.js, visionPrompts.js, aiSystemPrompt.js
   firebase/
      config.js
   styles/ & assets/

server/
   index.js           # Express proxy for Vertex/Generative Language API and Calendar OAuth
```


## Scripts

- `npm run dev` — Start Vite dev server (frontend only) at `http://localhost:5173`.
- `npm run server` — Start the backend proxy at `http://localhost:8787`.
- `npm run dev:full` — Windows PowerShell helper: starts backend and then Vite automatically.
- `npm run build` — Build production assets into `dist/`.
- `npm run preview` — Preview the production build locally.
- `npm run lint` — Lint the project.


## Getting Started (Windows PowerShell)

1) Install dependencies

```powershell
npm install
```

2) Choose your AI setup

- Option A — Browser-only (quickest): put a Gemini API key into the frontend. Text chat and image analysis both use the browser key.
- Option B — Secure backend proxy: keep keys on the server. Text chat goes through the proxy; image analysis still needs a browser key (see Note below).

3A) Option A: Frontend-only keys

Create `./.env.local` (project root) with:

```
VITE_GEMINI_API_KEY=YOUR_GOOGLE_API_KEY
# Optional tuning
VITE_GEMINI_VISION_MODEL=gemini-2.0-flash-exp
```

Run the dev server:

```powershell
npm run dev
```

3B) Option B: Backend proxy + frontend

Create `./server/.env.local` with at least:

```
PORT=8787
CORS_ORIGIN=http://localhost:5173
VERTEX_API_KEY=YOUR_GOOGLE_API_KEY
# Optional (defaults shown or enforced when FREE_MODE=1)
VERTEX_LOCATION=us-central1
VERTEX_MODEL=gemini-2.5-flash-lite
FREE_MODE=1
```

Then set the frontend to route AI text through the proxy:

```
VITE_USE_VERTEX=1
```

Start both servers:

```powershell
npm run dev:full
# or, in two terminals
npm run server
npm run dev
```

Note on Image Analysis: the `visionClient.js` uses the browser key (`VITE_GEMINI_API_KEY`) directly. Even when `VITE_USE_VERTEX=1` is set for text, image analysis requires a valid `VITE_GEMINI_API_KEY` on the frontend.


## Environment Variables

Frontend (`.env.local` at repo root):

- `VITE_GEMINI_API_KEY` — Google Generative Language API key for text + vision (required for Vision features; optional if using proxy for text only).
- `VITE_USE_VERTEX` — Set to `1` to route text generation through the backend proxy at `/api/vertex/generate`.
- `VITE_GEMINI_VISION_MODEL` — Optional; defaults to `gemini-2.0-flash-exp`.

Backend (`server/.env.local`):

- `PORT` — Default `8787`.
- `CORS_ORIGIN` — Allowed origin for the frontend (e.g., `http://localhost:5173`).
- `VERTEX_API_KEY` — Google API key for Generative Language API (server-side).
- `VERTEX_PROJECT_ID`, `VERTEX_LOCATION`, `VERTEX_MODEL` — Optional model scoping and selection.
- `FREE_MODE` — `1` to enforce inexpensive models and safer limits.

Optional: Google Calendar OAuth (server) for the Festive Calendar scaffold

- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` — OAuth client.
- `BASE_URL` — Server base (default `http://localhost:8787`).
- `GOOGLE_REDIRECT_URI` — Defaults to `${BASE_URL}/api/gcal/auth/callback`.


## Features in Detail

- Language Selection: The first-run flow asks for a language. The whole UI switches via `LanguageContext` and the `t()` helper.
- Auth & Mock Mode: Firebase Auth is wired, and there are Mock Login buttons in `InitialAuth` for instant demos. Mock auth persists in session storage for the tab.
- Routing & Nav: Authenticated users land at `'/artisan'` (Artisan Dashboard). In artisan mode, the global navigation is hidden to provide an “app” feel.
- AI Assistant (`/ai`):
   - Text chat uses Gemini live when configured; otherwise, a helpful mock response bank.
   - Image Analysis modal lets you paste a URL or upload an image; returns actionable, photography-coach style feedback.
- Brand Studio (Profile):
   - Separate chat modals for Brand Name and Brand Story.
   - Story generation tuned to be expressive and evocative; name suggestions stay concise.
   - Apply results directly to your brand fields.
- Sales Snapshot:
   - Mock metrics (units, revenue, orders, AOV, margin, conversion, YoY) on both Profile and Dashboard.
   - “Refresh Mock Data” regenerates realistic numbers; supports ₹/$. 
- Extras:
   - Festive Calendar client and simple checkout route scaffolding.
   - Cart with quantity and total tracking.


## Configuration Notes

- Vite dev proxy forwards `/api/*` calls to the backend at `http://localhost:8787`:

```js
// vite.config.js
server: {
   proxy: { '/api': { target: 'http://localhost:8787', changeOrigin: true, secure: false } }
}
```

- `services/aiClient.js` selects the path at runtime:
   - If `VITE_USE_VERTEX=1` then text prompts are sent to `POST /api/vertex/generate` with your system instruction.
   - Otherwise, text prompts call Google directly from the browser using `VITE_GEMINI_API_KEY`.
   - Vision (image analysis) always uses the browser key.

- Firebase config is initialized in `src/firebase/config.js`. Analytics is guarded to avoid errors in unsupported environments. Do not place server secrets in the frontend.


## Build & Deploy

Build the frontend:

```powershell
npm run build
```

Preview locally:

```powershell
npm run preview
```

Production deployment options:

- Static hosting for `dist/` (Netlify, Vercel, Firebase Hosting, etc.). For live AI with browser key, set the `VITE_*` envs at build time and ensure you accept the risk of client-exposed keys.
- For secure AI calls, deploy `server/index.js` behind HTTPS (Node host or serverless) and point the frontend to it. Update CORS and, if needed, switch from Vite dev proxy to a full URL in `aiClient.js` for production.


## Troubleshooting

- “Missing VITE_GEMINI_API_KEY” (text):
   - If `VITE_USE_VERTEX=1` is NOT set, add a browser key to `.env.local`.
   - If using the proxy (`VITE_USE_VERTEX=1`) and you still see this for text, confirm the proxy server is running and the frontend was reloaded.

- “Missing VITE_GEMINI_API_KEY” (image analysis):
   - Vision always uses the browser key. Add `VITE_GEMINI_API_KEY` to `.env.local` even when using the backend proxy.

- CORS errors to `/api/*`:
   - Ensure the server is running on `8787` and `CORS_ORIGIN` matches your frontend origin.

- Port already in use:
   - Change `PORT` in `server/.env.local` or adjust Vite’s dev server config if needed.

- PowerShell execution policy blocks `dev:full`:
   - Start two terminals manually (`npm run server` and `npm run dev`), or allow the policy temporarily in an elevated shell.

- Firebase analytics warnings:
   - Analytics is optional; warnings are safe to ignore in development environments without measurement IDs.


## License

Prototype code for demonstration. Add a formal license before production use.


## Acknowledgements

Built with React + Vite. Icons by Lucide. Powered by Google Generative Language API (Gemini) when configured.
