import { motion } from "framer-motion";
import { useRef, useState, useEffect } from "react";
import logo from "./assets/logo.png";

export default function App() {
  const addressInputRef = useRef(null);
  const webviewRef = useRef(null);

  const [tabs, setTabs] = useState([
    {
      id: 1,
      url: "https://google.com",
      title: "Google",
      favicon: "",
    },
  ]);

  const [activeTabId, setActiveTabId] = useState(1);
  const [canGoBack, setCanGoBack] = useState(false);
  const [canGoForward, setCanGoForward] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [addressValue, setAddressValue] = useState("");

  const activeTab = tabs.find((t) => t.id === activeTabId);

  /* ---------------- NAVIGATION ---------------- */

  const navigate = (input) => {
    let formatted = input.trim();

    if (!formatted.startsWith("http")) {
      if (formatted.includes(".")) {
        formatted = "https://" + formatted;
      } else {
        formatted = `https://www.google.com/search?q=${formatted}`;
      }
    }

    webviewRef.current?.loadURL(formatted);

    setTabs((prev) =>
      prev.map((tab) =>
        tab.id === activeTabId ? { ...tab, url: formatted } : tab
      )
    );
  };

  const goBack = () => {
    if (webviewRef.current?.canGoBack()) webviewRef.current.goBack();
  };

  const goForward = () => {
    if (webviewRef.current?.canGoForward()) webviewRef.current.goForward();
  };

  const reload = () => {
    webviewRef.current?.reload();
  };

  /* ---------------- TAB MANAGEMENT ---------------- */

  const addTab = () => {
    const newTab = {
      id: Date.now(),
      url: "https://google.com",
      title: "New Tab",
      favicon: "",
    };

    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
  };

  const closeTab = (id) => {
    if (tabs.length === 1) return;

    const tabIndex = tabs.findIndex((t) => t.id === id);
    const newTabs = tabs.filter((t) => t.id !== id);

    setTabs(newTabs);

    if (id === activeTabId) {
      const newActive =
        newTabs[tabIndex - 1] || newTabs[tabIndex] || newTabs[0];
      setActiveTabId(newActive.id);
    }
  };

  /* ---------------- WEBVIEW EVENTS ---------------- */

  useEffect(() => {
    const webview = webviewRef.current;
    if (!webview) return;

    const updateNavigationState = () => {
      const currentURL = webview.getURL();
      const title = webview.getTitle();

      setCanGoBack(webview.canGoBack());
      setCanGoForward(webview.canGoForward());

      setTabs((prev) =>
        prev.map((tab) =>
          tab.id === activeTabId
            ? {
                ...tab,
                url: currentURL,
                title: title || "New Tab",
                favicon: `https://www.google.com/s2/favicons?domain=${new URL(
                  currentURL
                ).hostname}`,
              }
            : tab
        )
      );
    };

    const handleStartLoading = () => {
      setLoadingProgress(40);
    };

    const handleStopLoading = () => {
      setLoadingProgress(100);
      setTimeout(() => setLoadingProgress(0), 400);
    };

    webview.addEventListener("did-navigate", updateNavigationState);
    webview.addEventListener("did-navigate-in-page", updateNavigationState);
    webview.addEventListener("did-finish-load", updateNavigationState);
    webview.addEventListener("did-start-loading", handleStartLoading);
    webview.addEventListener("did-stop-loading", handleStopLoading);

    return () => {
      webview.removeEventListener("did-navigate", updateNavigationState);
      webview.removeEventListener("did-navigate-in-page", updateNavigationState);
      webview.removeEventListener("did-finish-load", updateNavigationState);
      webview.removeEventListener("did-start-loading", handleStartLoading);
      webview.removeEventListener("did-stop-loading", handleStopLoading);
    };
  }, [activeTabId]);

  useEffect(() => {
    window.addEventListener("cobble-url", (e) => {
      navigate(e.detail.replace("cobble://discord", "https://discord.gg/RgZzpvmVZK"));
      navigate(e.detail.replace("cobble://", "https://"));
    });
  }, []);


  /* ---------------- KEYBOARD SHORTCUTS ---------------- */

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.key.toLowerCase() === "t") {
        e.preventDefault();
        addTab();
      }

      if (e.ctrlKey && e.key.toLowerCase() === "w") {
        e.preventDefault();
        closeTab(activeTabId);
      }

      if (e.ctrlKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        addressInputRef.current?.focus();
        addressInputRef.current?.select();
      }

      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        goBack();
      }

      if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        goForward();
      }

      if (e.ctrlKey && e.key.toLowerCase() === "r") {
        e.preventDefault();
        reload();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeTabId, tabs]);

  useEffect(() => {
    if (activeTab?.url) {
      setAddressValue(activeTab.url.replace(/^https?:\/\//, ""));
    }
  }, [activeTabId]);

  /* ---------------- UI ---------------- */

  return (
    <div className="h-screen w-screen bg-neutral-950 overflow-hidden flex">

      {/* SIDEBAR */}
      <div className="w-16 bg-neutral-900/80 backdrop-blur-lg flex flex-col items-center py-4 gap-4 border-r border-white/10">
        {tabs.map((tab) => (
          <div
            key={tab.id}
            className={`group relative w-10 h-10 rounded-xl flex items-center justify-center text-xs cursor-pointer transition ${
              activeTabId === tab.id
                ? "bg-neutral-700 text-white"
                : "bg-neutral-800/60 text-neutral-400 hover:bg-neutral-700"
            }`}
            onClick={() => setActiveTabId(tab.id)}
          >
            {tab.favicon ? (
              <img src={tab.favicon} className="w-4 h-4" />
            ) : (
              tab.title.charAt(0)
            )}

            {tabs.length > 1 && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  closeTab(tab.id);
                }}
                className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-neutral-800 text-[10px] opacity-0 group-hover:opacity-100 transition hover:bg-red-500 hover:text-white"
              >
                ✕
              </button>
            )}
          </div>
        ))}

        <button
          onClick={addTab}
          className="w-10 h-10 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white transition"
        >
          +
        </button>
      </div>

      {/* MAIN AREA */}
      <div className="flex-1 flex flex-col relative">

        {/* NAVBAR */}
        <div className="w-full h-12 relative z-50 drag select-none shadow-[0_6px_18px_rgba(0,0,0,0.3)]">
          <div className="relative h-full w-full px-6 flex items-center gap-4">

            <div className="flex items-center gap-3 text-neutral-300 text-sm shrink-0">
              <img src={logo} alt="logo" className="w-5 h-5 opacity-90" />
              <span>Cobblestone</span>
            </div>

            <div className="flex items-center gap-2 no-drag shrink-0">
              <NavButton disabled={!canGoBack} onClick={goBack}>←</NavButton>
              <NavButton disabled={!canGoForward} onClick={goForward}>→</NavButton>
              <NavButton onClick={reload}>⟳</NavButton>
            </div>

            <div className="flex-1 min-w-0 no-drag">
              <div className="flex items-center  bg-neutral-800/70 rounded-xl px-3">
                {activeTab?.favicon && (
                  <img src={activeTab.favicon} className="w-4 h-4 mr-2" />
                )}
                <input
                  ref={addressInputRef}
                  value={addressValue}
                  onChange={(e) => setAddressValue(e.target.value)}
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      navigate(addressValue);
                    }
                  }}
                  className="flex-1 bg-transparent outline-none text-neutral-200 py-1"
                />
              </div>
            </div>
            {/* Traffic Lights */}
            <div className="flex items-center gap-3 no-drag shrink-0">
              <TrafficLight
                color="bg-yellow-400"
                label="Minimize"
                onClick={() => window.api.send("window:minimize")}
              />
              <TrafficLight
                color="bg-green-500"
                label="Maximize"
                onClick={() => window.api.send("window:maximize")}
              />
              <TrafficLight
                color="bg-red-500"
                label="Close"
                onClick={() => window.api.send("window:close")}
              />
            </div>
          </div>
          {loadingProgress > 0 && (
            <div
              className="absolute bottom-0 left-0 h-0.5 bg-blue-500 transition-all duration-300"
              style={{ width: `${loadingProgress}%` }}
            />
          )}
        </div>

        {/* WEBVIEW */}
        <div className="flex-1 p-3">
          <div className="w-full h-full rounded-xl overflow-hidden bg-neutral-900 shadow-xl relative">
            {activeTab && (
              <webview
                ref={webviewRef}
                src={activeTab.url}
                className="absolute inset-0 w-full h-full"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- COMPONENTS ---------------- */

function NavButton({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-2 py-1 rounded-md text-neutral-300 transition ${
        disabled
          ? "opacity-30 cursor-not-allowed"
          : "hover:bg-neutral-800/60 cursor-pointer"
      }`}
    >
      {children}
    </button>
  );
}

function TrafficLight({ color, onClick, label }) {
  return (
    <div className="relative group">
      <motion.div
        whileHover={{ scale: 1.2 }}
        onClick={onClick}
        className={`w-3 h-3 rounded-full ${color} cursor-pointer`}
      />
      <div className="absolute top-6 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition text-xs bg-neutral-800 text-white px-2 py-1 rounded whitespace-nowrap pointer-events-none">
        {label}
      </div>
    </div>
  );
}
