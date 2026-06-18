/** Design tokens — Limeira Gás e Água */
export const colors = {
  primary: "#0D6B3D",
  primaryDark: "#0A4F2D",
  primaryLight: "#E8F5EC",
  accent: "#F4C400",
  accentDark: "#D89B00",
  accentBg: "#FFF3BF",
  blue: "#1E73D8",
  sidebar: "#0A4F2D",
  sidebarBorder: "#0D6B3D",
  sidebarText: "#FFFFFF",
  sidebarMuted: "#A8C9B4",
  sidebarActive: "#F4C400",
  background: "#F8FAF8",
  surface: "#FFFFFF",
  brandArtWhite: "#FFFFFF",
  border: "#D9E4D9",
  borderLight: "#E5EDE5",
  text: "#163020",
  textSecondary: "#5C6B61",
  textMuted: "#8A968E",
  danger: "#C62828",
  dangerBg: "#FFEBEE",
  info: "#1E73D8",
  infoBg: "#E8F2FC",
  warning: "#D89B00",
  warningBg: "#FFF3BF",
  success: "#1E8E3E",
  successBg: "#E8F5EC",
  successStrong: "#0D6B3D",
  neutral: "#5C6B61",
  neutralBg: "#EEF2EE",
  tabInactive: "#5C6B61",
  tableHeader: "#F3F7F3",
  overlay: "rgba(10, 79, 45, 0.45)",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 18,
  field: 10,
  pill: 999,
};

export const fieldRadius = 10;

export const shadows = {
  card: {
    shadowColor: "#0A4F2D",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 2,
  },
  header: {
    shadowColor: "#0A4F2D",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
  },
};

export const typography = {
  display: { fontSize: 28, fontWeight: "800" as const, letterSpacing: -0.5 },
  title: { fontSize: 22, fontWeight: "700" as const },
  heading: { fontSize: 17, fontWeight: "700" as const },
  body: { fontSize: 14, fontWeight: "400" as const, lineHeight: 21 },
  bodyStrong: { fontSize: 14, fontWeight: "600" as const },
  caption: { fontSize: 12, fontWeight: "400" as const, lineHeight: 18 },
  label: { fontSize: 11, fontWeight: "700" as const, letterSpacing: 0.4 },
  tableHeader: { fontSize: 11, fontWeight: "700" as const, letterSpacing: 0.5, textTransform: "uppercase" as const },
};

export const layout = {
  contentMaxWidth: 1280,
  sidebarWidth: 260,
  sidebarCompactWidth: 72,
};

export const fontFamily = "Poppins, system-ui, -apple-system, sans-serif";

export const cssVars = `
@import url('https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800&display=swap');
:root {
  --color-primary: #0D6B3D;
  --color-primary-dark: #0A4F2D;
  --color-secondary: #0A4F2D;
  --color-accent: #F4C400;
  --color-accent-light: #FFF3BF;
  --color-bg: #F8FAF8;
  --color-white: #FFFFFF;
  --color-surface: #FFFFFF;
  --color-border: #D9E4D9;
  --color-text: #163020;
  --color-text-muted: #5C6B61;
  --color-error: #C62828;
  --color-success: #1E8E3E;
  --color-warning: #D89B00;
  --color-info: #1E73D8;
  --font-sans: 'Poppins', system-ui, -apple-system, sans-serif;
}
html, body, #root, input, textarea, button, select {
  font-family: var(--font-sans);
}
`;
