import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/useTheme";

const themes = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

export function AppearanceOptions({ compact = false }: { compact?: boolean }) {
  const { preference, setPreference } = useTheme();
  return (
    <div className={compact ? "pp-theme-switch" : "pp-theme-options"} role="group" aria-label="Appearance">
      {themes.map(({ value, label, icon: Icon }) => (
        <button key={value} type="button" className="pp-theme-option" title={label}
          aria-label={label} aria-pressed={preference === value} onClick={() => setPreference(value)}>
          <Icon size={compact ? 16 : 18} aria-hidden="true" />
          {!compact && <strong>{label}</strong>}
        </button>
      ))}
    </div>
  );
}
