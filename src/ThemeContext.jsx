import { createContext, useContext, useState, useEffect } from "react";
import { Theme } from "@astryxdesign/core/theme";
import { themes, defaultThemeSlug } from "./astryx-themes";

const ThemeModeContext = createContext({
  mode: "light",
  setMode: () => {},
  toggleMode: () => {},
});

export function useThemeMode() {
  return useContext(ThemeModeContext);
}

export function AstryxThemeProvider({ children }) {
  const [mode, setMode] = useState(() => {
    try {
      const urlTheme = new URLSearchParams(window.location.search).get("theme");
      if (urlTheme === "dark" || urlTheme === "light") return urlTheme;
      const saved = localStorage.getItem("katalis_theme_mode");
      return saved === "dark" || saved === "light" ? saved : "light";
    } catch {
      return "light";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem("katalis_theme_mode", mode);
    } catch {
      // ignore storage errors
    }
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const toggleMode = () => setMode((prev) => (prev === "light" ? "dark" : "light"));

  return (
    <ThemeModeContext.Provider value={{ mode, setMode, toggleMode }}>
      <Theme theme={themes[defaultThemeSlug]} mode={mode}>
        <div className="min-h-screen bg-body text-primary transition-colors duration-150">
          {children}
        </div>
      </Theme>
    </ThemeModeContext.Provider>
  );
}
