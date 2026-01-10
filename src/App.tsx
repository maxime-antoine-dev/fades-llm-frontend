import { useMemo, useState } from "react";
import AnalyzePage from "./pages/AnalyzePage";
import PlaceholderPage from "./pages/PlaceholderPage";
import type { NavbarMenuItem } from "./components/Navbar";
import Navbar from "./components/Navbar";

type PageKey = "analyze" | "about" | "code";

export default function App() {
  // Simple client-side routing without react-router
  const [page, setPage] = useState<PageKey>("analyze");

  const menuItems: NavbarMenuItem[] = [
    { label: "Analyse", enabled: false, onClick: () => setPage("analyze") },
    { label: "About", enabled: false, onClick: () => setPage("about") },
    { label: "Code", enabled: false, onClick: () => setPage("code") },
  ];

  const content = useMemo(() => {
    if (page === "about") return <PlaceholderPage title="About" />;
    if (page === "code") return <PlaceholderPage title="Code" />;
    return <AnalyzePage />;
  }, [page]);

  return (
    <div className="app">
      <Navbar onHome={() => setPage("analyze")} menuItems={menuItems} />
      <main className="main">{content}</main>
    </div>
  );
}
