# Agora

Agora is a civic participation site with a home page, a development plan, and shared login and sign-up forms.

## Structure

```text
index.html                 Home page content
devplan.html               Development plan content
src/
  App.tsx                  Shared React shell, auth drawer, and home overlay behavior
  Navbar.tsx               Shared navigation
  theme.ts                 Shared colors and typography
  index.css                Shared and page-specific styles
  main.tsx                 React entry point
  components/auth/         Login, sign-up, and password reset forms
public/favicon.svg         Site icon
vite.config.ts             Vite build entries
```

## Where to edit things

- Home page content: `index.html`
- Development Plan content: `devplan.html`
- Navbar: `src/Navbar.tsx`
- Colors and fonts: `src/theme.ts`
- Shared and page styles: `src/index.css`
- Login and sign-up: `src/components/auth/`
