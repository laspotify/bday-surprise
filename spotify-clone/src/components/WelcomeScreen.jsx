import React, { useEffect, useMemo, useState } from "react";
import {
  Apple,
  Smartphone,
  Monitor,
  Laptop,
  Tablet,
  HelpCircle,
  Sparkles,
  Play,
} from "lucide-react";
import {
  detectOS,
  detectDeviceType,
  getOSGreeting,
  OS,
} from "../utils/deviceDetection.js";

const OS_ICON = {
  [OS.IOS]: Smartphone,
  [OS.IPADOS]: Tablet,
  [OS.ANDROID]: Smartphone,
  [OS.WINDOWS]: Monitor,
  [OS.MAC]: Laptop,
  [OS.LINUX]: Monitor,
  [OS.CHROME_OS]: Laptop,
  [OS.UNKNOWN]: HelpCircle,
};

function getTimeGreeting() {
  const h = new Date().getHours();
  if (h < 5) return "Still up";
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export default function WelcomeScreen() {
  const [os, setOs] = useState(OS.UNKNOWN);
  const [device, setDevice] = useState("desktop");

  useEffect(() => {
    setOs(detectOS());
    setDevice(detectDeviceType());
  }, []);

  const greeting = useMemo(() => getOSGreeting(os), [os]);
  const timeGreeting = useMemo(() => getTimeGreeting(), []);
  const Icon = OS_ICON[os] || HelpCircle;
  const useApple = os === OS.IOS || os === OS.IPADOS || os === OS.MAC;

  return (
    <section className="pt-10 pb-6 animate-fade-in">
      {/* Hero */}
      <div className="flex flex-col gap-6 max-w-3xl">
        <div className="inline-flex items-center gap-2 self-start px-3 py-1.5 rounded-full glass-subtle text-xs font-medium text-text-secondary">
          <Sparkles className="w-3.5 h-3.5 text-brand" />
          <span>
            Detected: <span className="text-white">{os}</span> · {device}
          </span>
        </div>

        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05]">
          {timeGreeting}.
          <br />
          <span className="bg-gradient-to-r from-white via-white to-text-secondary bg-clip-text text-transparent">
            {greeting.headline}
          </span>
        </h1>

        <p className="text-lg sm:text-xl text-text-secondary max-w-xl">
          {greeting.sub}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button className="group inline-flex items-center gap-2 bg-white text-black font-semibold px-6 py-3 rounded-full hover:scale-[1.03] active:scale-[0.98] transition-transform shadow-lg shadow-white/10">
            {useApple ? (
              <Apple className="w-4 h-4" fill="black" />
            ) : (
              <Icon className="w-4 h-4" />
            )}
            {greeting.cta}
          </button>
          <button className="inline-flex items-center gap-2 text-white font-semibold px-6 py-3 rounded-full glass-subtle hover:bg-white/10 transition">
            <Play className="w-4 h-4" fill="currentColor" />
            Try a sample
          </button>
        </div>
      </div>

      {/* Quick-access tiles */}
      <div className="mt-12 grid grid-cols-2 lg:grid-cols-3 gap-3">
        {[
          { name: "Liked Songs", g: "from-indigo-500 to-sky-300" },
          { name: "Daily Mix 1", g: "from-emerald-500 to-teal-300" },
          { name: "Discover Weekly", g: "from-fuchsia-600 to-rose-400" },
          { name: "Release Radar", g: "from-amber-500 to-orange-400" },
          { name: "Chill Vibes", g: "from-violet-500 to-purple-400" },
          { name: "On Repeat", g: "from-red-500 to-pink-400" },
        ].map((t) => (
          <button
            key={t.name}
            className="group flex items-center gap-3 glass-subtle hover:bg-white/10 rounded-md overflow-hidden text-left transition"
          >
            <div
              className={`w-16 h-16 bg-gradient-to-br ${t.g} shrink-0`}
              aria-hidden
            />
            <span className="text-sm font-semibold pr-3 truncate">{t.name}</span>
            <span className="ml-auto mr-3 opacity-0 group-hover:opacity-100 transition">
              <span className="w-10 h-10 rounded-full bg-brand text-black flex items-center justify-center shadow-lg shadow-brand/30">
                <Play className="w-4 h-4" fill="black" />
              </span>
            </span>
          </button>
        ))}
      </div>

      {/* Featured row placeholder */}
      <div className="mt-14">
        <div className="flex items-end justify-between mb-4">
          <h2 className="text-2xl font-bold tracking-tight">Made for you</h2>
          <button className="text-xs font-semibold text-text-secondary hover:text-white transition uppercase tracking-wider">
            Show all
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {[
            ["Late Night Tape", "from-slate-700 to-slate-900"],
            ["Golden Hour", "from-yellow-500 to-orange-700"],
            ["Neon Drift", "from-pink-500 to-purple-700"],
            ["Forest Hymns", "from-green-600 to-emerald-900"],
            ["Static Bloom", "from-cyan-500 to-blue-800"],
          ].map(([title, g]) => (
            <div
              key={title}
              className="glass-subtle rounded-lg p-4 hover:bg-white/10 transition cursor-pointer group"
            >
              <div
                className={`relative aspect-square rounded-md bg-gradient-to-br ${g} shadow-xl mb-3`}
              >
                <button className="absolute bottom-2 right-2 w-11 h-11 rounded-full bg-brand text-black flex items-center justify-center shadow-xl shadow-black/40 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition">
                  <Play className="w-4 h-4" fill="black" />
                </button>
              </div>
              <div className="text-sm font-semibold truncate">{title}</div>
              <div className="text-xs text-text-secondary truncate">
                Personal mix
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
