import { useEffect, useState } from 'react';

// Colours for each theme are defined in styles.css under [data-theme="..."]
const THEMES = ['indigo', 'emerald', 'sunset', 'midnight'];

export default function ThemePicker() {
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return THEMES.includes(saved) ? saved : 'indigo';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <div className="themes" role="group" aria-label="Colour theme">
      {THEMES.map((name) => (
        <button
          key={name}
          type="button"
          className={`swatch ${name}`}
          aria-label={`${name} theme`}
          aria-pressed={theme === name}
          title={name}
          onClick={() => setTheme(name)}
        />
      ))}
    </div>
  );
}
