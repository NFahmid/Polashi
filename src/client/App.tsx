import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import Home from "./screens/Home";
import RoomScreen from "./screens/Room";
import Backdrop from "./components/Backdrop";
import Table from "./screens/Table";
import { loadSession, newCode, saveName, saveSession } from "./session";
import type { Fatal } from "./net/useRoom";
import { CODE_PATTERN } from "../shared/types";

// Dev-only pages, kept out of the players' bundle.
const ScenePreview = lazy(() => import("./screens/ScenePreview"));
const BragVideo = lazy(() => import("./screens/BragVideo"));

interface Entry {
  code: string;
  name: string;
  create: boolean;
}

function codeFromPath(): string | null {
  const m = window.location.pathname.match(/^\/r\/([A-Za-z]{4})\/?$/);
  const code = m?.[1].toUpperCase() ?? null;
  return code && CODE_PATTERN.test(code) ? code : null;
}

function go(path: string, replace = false) {
  if (window.location.pathname === path) return;
  if (replace) window.history.replaceState(null, "", path);
  else window.history.pushState(null, "", path);
}

function tableCodeFromPath(): string | null {
  const m = window.location.pathname.match(/^\/r\/([A-Za-z]{4})\/table\/?$/);
  const code = m?.[1].toUpperCase() ?? null;
  return code && CODE_PATTERN.test(code) ? code : null;
}

export default function App() {
  if (import.meta.env.DEV && window.location.pathname === "/dev/scenes") return <Suspense><ScenePreview /></Suspense>;
  if (import.meta.env.DEV && window.location.pathname === "/dev/brag") return <Suspense><BragVideo /></Suspense>;
  const tableCode = tableCodeFromPath();
  if (tableCode) {
    return (
      <>
        <Backdrop />
        <Table code={tableCode} />
      </>
    );
  }
  return <PlayerApp />;
}

function PlayerApp() {
  const [pathCode, setPathCode] = useState(codeFromPath);
  const [entry, setEntry] = useState<Entry | null>(() => {
    const s = loadSession();
    const code = codeFromPath();
    return s && code && s.code === code ? { code, name: s.name, create: false } : null;
  });
  const [notice, setNotice] = useState<string | null>(null);
  const [mountKey, setMountKey] = useState(0);
  const [replaced, setReplaced] = useState(false);

  useEffect(() => {
    const onPop = () => {
      const code = codeFromPath();
      setPathCode(code);
      if (!code || code !== entry?.code) {
        setEntry(null);
        saveSession(null);
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [entry]);

  const enter = (e: Entry) => {
    saveName(e.name);
    saveSession({ code: e.code, name: e.name });
    setNotice(null);
    setReplaced(false);
    setEntry(e);
    setPathCode(e.code);
    go(`/r/${e.code}`);
  };

  const leave = useCallback((message: string | null, keepCode: boolean) => {
    saveSession(null);
    setEntry(null);
    setNotice(message);
    if (!keepCode) {
      setPathCode(null);
      go("/", true);
    }
  }, []);

  const onFatal = useCallback(
    (kind: Fatal, message: string) => {
      if (kind === "codeTaken" && entry) {
        const code = newCode();
        saveSession({ code, name: entry.name });
        setEntry({ ...entry, code });
        setPathCode(code);
        go(`/r/${code}`, true);
      } else if (kind === "replaced") {
        setReplaced(true);
      } else if (kind === "join") {
        leave(message, true);
      } else if (kind === "noRoom") {
        leave(message, false);
      } else {
        leave("The host removed you from the room.", false);
      }
    },
    [entry, leave],
  );

  if (replaced && entry) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-[17px] font-semibold">This game is open in another tab.</p>
        <button
          className="h-12 rounded-full bg-ink px-6 text-[15px] font-semibold text-white"
          onClick={() => {
            setReplaced(false);
            setMountKey((k) => k + 1);
          }}
        >
          Use it here
        </button>
      </main>
    );
  }

  if (entry) {
    return (
      <>
        <Backdrop />
        <RoomScreen
        key={`${entry.code}:${mountKey}`}
        code={entry.code}
        name={entry.name}
        create={entry.create}
        onFatal={onFatal}
        onLeave={() => leave(null, false)}
        />
      </>
    );
  }

  return (
    <>
      <Backdrop strong />
      <Home
      code={pathCode}
      notice={notice}
      onCreate={(name) => enter({ code: newCode(), name, create: true })}
      onJoin={(name, code) => enter({ code, name, create: false })}
      onClearCode={() => {
        setPathCode(null);
        setNotice(null);
        go("/");
      }}
      />
    </>
  );
}
