# Agora

Agora is a civic participation site built as one React app with client-side routing.

## Structure

```text
index.html                 React app entry point
vercel.json                App-route fallback
src/
  App.tsx                  App shell, page transitions, and route table
  theme.ts                 MUI theme (used by the auth forms)
  index.css                Design tokens, buttons, and page styles
  main.tsx                 React entry point
  pages/
    Home.tsx               Home page content
    Issues.tsx, NearMe.tsx, Analytics.tsx  Placeholders until built
    DevPlan.tsx            Development Plan content
  components/
    TopBar.tsx (+ .css)    Top bar and full-screen mobile menu
    PagePlaceholder.tsx    Shared placeholder page
    DevPlanLink.tsx        Floating link to /devplan
    auth/                  Login, sign-up, and password reset forms
  data/                    Types, mock data, and api.ts
public/favicon.svg         Site icon
vite.config.ts             Vite configuration
```

## Where to edit things

- App pages: add a file in `src/pages/` and its route in `src/App.tsx`
- Home page content: `src/pages/Home.tsx`
- Development Plan content: `src/pages/DevPlan.tsx`
- Top bar and nav links: `src/components/TopBar.tsx`; styles: `src/components/TopBar.css`
- Colors and fonts: CSS variables at the top of `src/index.css`
- Page styles: `src/index.css`
- Login and sign-up: `src/components/auth/`
