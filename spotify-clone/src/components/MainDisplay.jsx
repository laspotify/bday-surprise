import React from "react";
import { Bell, ChevronLeft, ChevronRight, User, Plus } from "lucide-react";
import WelcomeScreen from "./WelcomeScreen.jsx";
import FileImporter from "./FileImporter.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";

export default function MainDisplay({ children, onOpenImport }) {
  const { tracks, loading } = useLibrary();
  const hasLibrary = tracks.length > 0;

  return (
    <main className="md:ml-72 mb-24 min-h-screen p-2">
      <div className="relative rounded-2xl overflow-hidden ambient-gradient min-h-[calc(100vh-7rem)]">
        {/* Sticky translucent top bar */}
        <header className="sticky top-0 z-20 glass-strong px-6 py-3 flex items-center justify-between rounded-t-2xl">
          <div className="flex items-center gap-2">
            <button className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white/80 hover:text-white transition" aria-label="Back">
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button className="w-8 h-8 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white/60 hover:text-white transition" aria-label="Forward">
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={onOpenImport}
              className="inline-flex items-center gap-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition"
            >
              <Plus className="w-3.5 h-3.5" /> Import
            </button>
            <button className="w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 flex items-center justify-center text-white/80 hover:text-white transition" aria-label="Notifications">
              <Bell className="w-4 h-4" />
            </button>
            <button className="w-9 h-9 rounded-full bg-gradient-to-br from-brand to-emerald-700 flex items-center justify-center shadow-md" aria-label="Profile">
              <User className="w-4 h-4 text-black" strokeWidth={2.5} />
            </button>
          </div>
        </header>

        {/* Scrollable content */}
        <div className="px-6 sm:px-8 pb-12">
          {children ?? (
            <>
              <WelcomeScreen />
              {!loading && (
                <section className="mt-8">
                  <h2 className="text-xl font-bold mb-3 tracking-tight">
                    {hasLibrary ? "Add more music" : "Start your library"}
                  </h2>
                  <FileImporter />
                </section>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
