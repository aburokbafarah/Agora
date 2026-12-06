# Agora

Agora is a civic participation site built as one React app with client-side routing.

Ray's locally implemented statistics and plain-language question module: [code map, API examples, tests and integration limits](docs/analytics/RAY_ANALYTICS.md). It adds backend capabilities; question/chart UI and current hosted-data verification remain pending.

## Structure

```text
index.html                 React app entry point
navbar.css                 Shared navbar styles
public/videos/             Homepage hero video and poster (see its README)
vercel.json                App-route fallback
src/
  App.tsx                  App shell and route table
  Navbar.tsx               Shared React navbar
  theme.ts                 Shared colors and typography
  index.css                React app styles
  main.tsx                 React entry point
  pages/
    Home.tsx               Home page content
    DevPlan.tsx            Development Plan content
  components/auth/         Login, sign-up, and password reset forms
public/favicon.svg         Site icon
vite.config.ts             Vite configuration
```

## Where to edit things

- App pages: add a file in `src/pages/` and its route in `src/App.tsx`
- Home page content: `src/pages/Home.tsx`
- Development Plan content: `src/pages/DevPlan.tsx`
- Navbar and its scroll behavior: `src/Navbar.tsx`; styles: `navbar.css`
- Homepage hero: `src/components/HomeHero.tsx`; video files: `public/videos/`
- Colors and fonts: `src/theme.ts`
- Page styles: `src/index.css`
- Login and sign-up: `src/components/auth/`
