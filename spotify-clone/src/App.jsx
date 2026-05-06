import React, { useState } from "react";
import Sidebar from "./components/Sidebar.jsx";
import MainDisplay from "./components/MainDisplay.jsx";
import PlayerControls from "./components/PlayerControls.jsx";
import ImportModal from "./components/ImportModal.jsx";
import { LibraryProvider } from "./context/LibraryContext.jsx";
import { PlayerProvider } from "./context/PlayerContext.jsx";

export default function App() {
  const [importOpen, setImportOpen] = useState(false);

  return (
    <LibraryProvider>
      <PlayerProvider>
        <div className="min-h-screen bg-black text-white font-sans antialiased">
          <Sidebar onOpenImport={() => setImportOpen(true)} />
          <MainDisplay onOpenImport={() => setImportOpen(true)} />
          <PlayerControls />
          <ImportModal open={importOpen} onClose={() => setImportOpen(false)} />
        </div>
      </PlayerProvider>
    </LibraryProvider>
  );
}
