import { Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext.jsx";
import "./ThemeToggle.css";

/** Compact sliding theme switch matching TenantOS's blue monochromatic UI. */
export default function ThemeToggle() {
  const { mode, toggleTheme } = useTheme();
  const isDark = mode === "dark";

  return (
    <button
      type="button"
      className={`theme-toggle ${isDark ? "is-dark" : "is-light"}`}
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={`Switch to ${isDark ? "light" : "dark"} theme`}
      title={`Switch to ${isDark ? "light" : "dark"} theme`}
    >
      <span className="theme-toggle-track" aria-hidden="true">
        <span className="theme-toggle-icon theme-toggle-sun"><Sun size={17} strokeWidth={2.4} /></span>
        <span className="theme-toggle-icon theme-toggle-moon"><Moon size={17} strokeWidth={2.4} /></span>
        <span className="theme-toggle-thumb" />
      </span>
    </button>
  );
}
