import { useMemo, useState } from "react";
import AnalyzePage from "./pages/AnalyzePage";
import PlaceholderPage from "./pages/PlaceholderPage";
import type { NavbarMenuItem } from "./components/Navbar";
import Navbar from "./components/Navbar";

type PageKey = "analyze" | "about" | "code";

// Keep both in case you used older keys before
const ANALYZE_STORAGE_KEYS = [
  "fades.analyze.state.v1",
  "fades.analyze.state.v2",
  "fades.analyze.state.v3",
];

export default function App() {
  const [page, setPage] = useState<PageKey>("analyze");
  const [resetNonce, setResetNonce] = useState(0);

  const resetAllAndGoHome = () => {
    try {
      for (const k of ANALYZE_STORAGE_KEYS) localStorage.removeItem(k);
    } catch {
      // ignore
    }
    setPage("analyze");
    setResetNonce((n) => n + 1); // forces AnalyzePage remount
  };

  const menuItems: NavbarMenuItem[] = [
    { label: "Analyse", enabled: false, onClick: () => setPage("analyze") },
    { label: "About", enabled: false, onClick: () => setPage("about") },
    { label: "Code", enabled: false, onClick: () => setPage("code") },
  ];

  const content = useMemo(() => {
    if (page === "about") return <PlaceholderPage title="About" />;
    if (page === "code") return <PlaceholderPage title="Code" />;
    return <AnalyzePage key={resetNonce} />;
  }, [page, resetNonce]);

  return (
    <div className="app">
      <Navbar onHome={resetAllAndGoHome} menuItems={menuItems} />
      <main className="main">{content}</main>
    </div>
  );
}
