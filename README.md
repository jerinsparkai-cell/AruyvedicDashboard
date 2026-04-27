# Ayurvedic Wellness Admin Dashboard (Dubai)

React + Tailwind dashboard for intake, pre-auth, invoicing, claims, and audit logs using Google Sheets + Apps Script (no backend server).

## 1) File/Folder Structure

```text
ayurminar_project/
├─ apps-script/
│  └─ Code.gs
├─ docs/
│  └─ google-sheets-setup.md
├─ src/
│  ├─ components/
│  │  ├─ LoginScreen.jsx
│  │  └─ RevenueDashboard.jsx
│  ├─ data/
│  │  └─ seed.js
│  ├─ services/
│  │  └─ appsScriptApi.js
│  ├─ utils/
│  │  └─ helpers.js
│  ├─ App.jsx
│  ├─ index.css
│  └─ main.jsx
├─ index.html
└─ README.md
```

## 2) Deploy + Run (Under 10 Steps)

1. Run `npm install`.
2. Create Google Sheet tabs/columns using `docs/google-sheets-setup.md`.
3. Open Apps Script and paste `apps-script/Code.gs`.
4. Set `SPREADSHEET_ID` in `Code.gs`.
5. Deploy Apps Script as web app (`Execute as Me`, `Anyone with link`).
6. Copy web app URL into `src/services/appsScriptApi.js` (`APPS_SCRIPT_URL`).
7. Run `npm run dev` and test locally.
8. Push to GitHub and connect to Netlify (or use `npm run build` + GitHub Pages).
9. In production, change default role passwords in `src/config.js`.

## 3) API/Credentials Notes

- `src/services/appsScriptApi.js` contains a clear placeholder for Apps Script URL.
- `apps-script/Code.gs` contains a clear placeholder for Google Sheet ID.
- No backend server is required.
# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
