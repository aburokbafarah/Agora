# Agora

Agora is a civic participation site. The main site is one React app with client-side routing; `devplan.html` is a standalone document.

## Structure

```text
index.html                 Only React app entry point
devplan.html               Standalone Development Plan page
devplan.css                Standalone page and navbar styles
vercel.json                App-route fallback; leaves the standalone page available
src/
  App.tsx                  App shell and route table
  Navbar.tsx               Shared React navbar
  theme.ts                 Shared colors and typography
  index.css                React app styles
  main.tsx                 React entry point
  pages/
    Home.tsx               Home page content
  components/auth/         Login, sign-up, and password reset forms
public/favicon.svg         Site icon
vite.config.ts             Vite configuration
```

## Where to edit things

- App pages: add a file in `src/pages/` and its route in `src/App.tsx`
- Home page content: `src/pages/Home.tsx`
- Development Plan content: `devplan.html` (standalone HTML)
- Navbar: `src/Navbar.tsx` and `devplan.html`; copy navbar changes between both places
- Colors and fonts: `src/theme.ts`
- App styles: `src/index.css`; standalone page styles: `devplan.css`
- Login and sign-up: `src/components/auth/`
