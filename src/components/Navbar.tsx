export interface NavbarMenuItem {
  label: string;
  enabled: boolean;
  onClick: () => void;
}

interface NavbarProps {
  onHome: () => void;
  menuItems: NavbarMenuItem[];
}

export default function Navbar({ onHome, menuItems }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="navbar__inner">
        <button className="navbar__brand" onClick={onHome} type="button">
          FADES
        </button>

        <nav className="navbar__menu" aria-label="Top navigation">
          {menuItems.map((item) => (
            <button
              key={item.label}
              type="button"
              className="navbar__link"
              disabled={!item.enabled}
              onClick={item.onClick}
              title={!item.enabled ? "Coming soon" : item.label}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
