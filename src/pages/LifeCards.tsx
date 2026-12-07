import { useState, useRef, useEffect } from "react";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import AppLayout from "../components/layout/AppLayout";
import CardRenderer, {
  CardTemplate,
  CardData,
} from "../components/life-cards/CardRenderer";
import { collection, query, orderBy, limit, getDocs } from "firebase/firestore";
import { db } from "../lib/firebase";
import { Entry } from "../types";
import {
  Loader2,
  Download,
  Share2,
  Type,
  Palette,
  ArrowLeft,
  Image as ImageIcon,
} from "lucide-react";
import { toPng } from "html-to-image";
import { motion } from "motion/react";
import { ErrorToast } from "../components/ui/Toast";

export default function LifeCards() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const cardRef = useRef<HTMLDivElement>(null);

  const [loadingEntries, setLoadingEntries] = useState(false);
  const [recentEntries, setRecentEntries] = useState<Entry[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Card State
  const [template, setTemplate] = useState<CardTemplate>("classic");
  const [cardData, setCardData] = useState<CardData | null>(null);

  const [showDate, setShowDate] = useState(true);
  const [showEmotion, setShowEmotion] = useState(true);
  const [showAttribution, setShowAttribution] = useState(true);
  const [accentColor, setAccentColor] = useState(
    "bg-stone-50 dark:bg-stone-900 ",
  );

  const [exporting, setExporting] = useState(false);
  const [showPrivacyConfirm, setShowPrivacyConfirm] = useState(false);
  const [exportAction, setExportAction] = useState<"share" | "download" | null>(
    null,
  );

  useEffect(() => {
    // If state was passed via navigation, initialize it
    if (location.state?.cardData) {
      setCardData(location.state.cardData);
      if (location.state.template) {
        setTemplate(location.state.template);
      }
    } else if (user) {
      // Otherwise fetch recent entries to pick from
      loadRecentEntries();
    }
  }, [location.state, user]);

  const loadRecentEntries = async () => {
    if (!user) return;
    setLoadingEntries(true);
    try {
      const q = query(
        collection(db, "users", user.uid, "entries"),
        orderBy("createdAt", "desc"),
        limit(10),
      );
      const snap = await getDocs(q);
      setRecentEntries(
        snap.docs.map((d) => ({ id: d.id, ...d.data() }) as Entry),
      );
    } catch (err) {
      console.error("Failed to load entries", err);
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleSelectEntry = (entry: Entry) => {
    // Strip markdown tags naively for simple card text
    const cleanText = (entry.content || "").replace(/[*_#\[\]]/g, "").trim();
    const shortText =
      cleanText.length > 200 ? cleanText.substring(0, 200) + "..." : cleanText;

    setCardData({
      title: entry.title || "Untitled",
      text: shortText,
      date: entry.createdAt
        .toDate()
        .toLocaleDateString(undefined, {
          year: "numeric",
          month: "long",
          day: "numeric",
        }),
      emotion: entry.category || undefined, // If they used category for emotion/tag
      sourceAttribution: "— From My Journal",
    });
    setTemplate("classic");
  };

  const handleExportClick = (action: "share" | "download") => {
    if (!cardRef.current) {
      setErrorMessage("Error: Card reference is missing. Cannot export.");
      return;
    }
    setExportAction(action);
    setShowPrivacyConfirm(true);
  };

  const generateCardImage = async (): Promise<string> => {
    // A tiny tick to ensure React's layout effect has completed
    await new Promise((r) => setTimeout(r, 100));

    const image = await toPng(cardRef.current!, {
      pixelRatio: 2, // High-res
      backgroundColor: "#ffffff",
    });

    return image;
  };

  const executeExport = async () => {
    if (!exportAction) return;

    setShowPrivacyConfirm(false);
    setExporting(true);

    try {
      const image = await generateCardImage();

      if (exportAction === "share") {
        if (navigator.share && typeof navigator.canShare === "function") {
          try {
            const blob = await (await fetch(image)).blob();
            const file = new File([blob], "life-card.png", {
              type: "image/png",
            });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({
                files: [file],
                title: cardData?.title || "Life Card",
                text: "A moment from my journal.",
              });
              setExporting(false);
              return;
            } else {
              setErrorMessage("File sharing is not supported by your browser.");
            }
          } catch (shareErr: any) {
            if (shareErr.name === "AbortError") {
              // User cancelled the native share UI
              setExporting(false);
              return;
            }
            console.warn("Native share failed", shareErr);
            setErrorMessage("Sharing is unavailable right now.");
          }
        } else {
          setErrorMessage("Sharing is not supported by your browser.");
        }
      } else if (exportAction === "download") {
        const link = document.createElement("a");
        link.href = image;
        link.download = `life-card-${Date.now()}.png`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      }
    } catch (err) {
      console.error("Export failed with exception:", err);
      setErrorMessage("Couldn't create the card image. Please try again.");
    } finally {
      setExporting(false);
      setExportAction(null);
    }
  };

  if (!cardData) {
    return (
      <AppLayout>
        <ErrorToast
          message={errorMessage}
          onClose={() => setErrorMessage(null)}
        />
        <div className="max-w-4xl mx-auto py-12 px-6">
          <div className="mb-12">
            <h1 className="text-3xl font-serif text-stone-900 dark:text-stone-100 mb-2">
              Life Cards
            </h1>
            <p className="text-stone-500 dark:text-stone-400 ">
              Turn a memory into something worth keeping.
            </p>
          </div>

          <div className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-xl p-8 shadow-sm">
            <h2 className="text-lg font-medium text-stone-900 dark:text-stone-100 mb-6">
              Create from a recent entry
            </h2>
            {loadingEntries ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-stone-400 dark:text-stone-500 " />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {recentEntries.map((entry) => (
                  <button
                    key={entry.id}
                    onClick={() => handleSelectEntry(entry)}
                    className="text-left p-4 rounded-xl border border-stone-200 dark:border-stone-800 hover:border-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors"
                  >
                    <h3 className="font-medium text-stone-900 dark:text-stone-100 mb-1">
                      {entry.title || "Untitled"}
                    </h3>
                    <p className="text-sm text-stone-500 dark:text-stone-400 truncate">
                      {entry.content?.replace(/[*_#]/g, "")}
                    </p>
                    <div className="mt-2 text-xs text-stone-400 dark:text-stone-500 ">
                      {entry.createdAt.toDate().toLocaleDateString()}
                    </div>
                  </button>
                ))}
              </div>
            )}

            <div className="mt-8 pt-8 border-t border-stone-100 dark:border-stone-800 ">
              <p className="text-sm text-stone-500 dark:text-stone-400 text-center">
                You can also create Life Cards directly from Ask My Past Self,
                Memory Lens, and individual Journal Entries.
              </p>
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <ErrorToast
        message={errorMessage}
        onClose={() => setErrorMessage(null)}
      />
      <div className="h-[calc(100vh-4rem)] md:h-screen flex flex-col md:flex-row overflow-hidden bg-stone-50 dark:bg-stone-900 w-full max-w-full">
        {/* Editor Controls */}
        <div className="w-full md:w-96 md:min-w-[24rem] shrink-0 bg-white dark:bg-[#262626] border-r border-stone-200 dark:border-stone-800 flex flex-col overflow-y-auto">
          <header className="p-4 md:p-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between sticky top-0 bg-white dark:bg-[#262626] z-10">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setCardData(null)}
                className="p-2 -ml-2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 rounded-lg"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <h1 className="text-lg font-serif font-medium text-stone-900 dark:text-stone-100 ">
                Card Editor
              </h1>
            </div>
          </header>

          <div className="p-4 md:p-6 space-y-8 flex-1">
            {/* Template Selection */}
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3 flex items-center gap-2">
                <Palette className="w-4 h-4" /> Template
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {(
                  ["classic", "moment", "reflection", "note"] as CardTemplate[]
                ).map((t) => {
                  if (
                    t === "reflection" &&
                    template !== "reflection" &&
                    !cardData.earlier
                  )
                    return null; // Only show reflection if data supports it
                  return (
                    <button
                      key={t}
                      onClick={() => setTemplate(t)}
                      className={`py-2 px-3 text-sm font-medium rounded-lg border capitalize transition-colors ${template === t ? "bg-stone-900 text-white border-stone-900" : "bg-white dark:bg-[#262626] text-stone-600 dark:text-stone-300 border-stone-200 dark:border-stone-800 hover:border-stone-300"}`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Content Editing */}
            <section className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3 flex items-center gap-2">
                <Type className="w-4 h-4" /> Content
              </h3>

              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={cardData.title}
                  onChange={(e) =>
                    setCardData({ ...cardData, title: e.target.value })
                  }
                  className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500"
                />
              </div>

              {template !== "reflection" ? (
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                    Body Text
                  </label>
                  <textarea
                    value={cardData.text}
                    onChange={(e) =>
                      setCardData({ ...cardData, text: e.target.value })
                    }
                    rows={4}
                    className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 resize-none"
                  />
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      Earlier
                    </label>
                    <textarea
                      value={cardData.earlier || ""}
                      onChange={(e) =>
                        setCardData({ ...cardData, earlier: e.target.value })
                      }
                      rows={2}
                      className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      More Recently
                    </label>
                    <textarea
                      value={cardData.later || ""}
                      onChange={(e) =>
                        setCardData({ ...cardData, later: e.target.value })
                      }
                      rows={2}
                      className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 text-sm resize-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-stone-600 dark:text-stone-300 mb-1">
                      What Changed
                    </label>
                    <textarea
                      value={cardData.change || ""}
                      onChange={(e) =>
                        setCardData({ ...cardData, change: e.target.value })
                      }
                      rows={2}
                      className="w-full px-3 py-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-stone-900 text-sm resize-none"
                    />
                  </div>
                </div>
              )}
            </section>

            {/* Toggles */}
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
                Visibility
              </h3>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showDate}
                  onChange={(e) => setShowDate(e.target.checked)}
                  className="rounded text-stone-900 dark:text-stone-100 focus:ring-stone-900"
                />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  Show Date
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showEmotion}
                  onChange={(e) => setShowEmotion(e.target.checked)}
                  className="rounded text-stone-900 dark:text-stone-100 focus:ring-stone-900"
                />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  Show Emotion Tag
                </span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showAttribution}
                  onChange={(e) => setShowAttribution(e.target.checked)}
                  className="rounded text-stone-900 dark:text-stone-100 focus:ring-stone-900"
                />
                <span className="text-sm font-medium text-stone-700 dark:text-stone-300">
                  Show Source Attribution
                </span>
              </label>
            </section>

            {/* Color Accent */}
            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400 mb-3">
                Color Accent
              </h3>
              <div className="flex gap-2">
                {[
                  "bg-stone-50 dark:bg-stone-900 ",
                  "bg-red-50",
                  "bg-blue-50",
                  "bg-emerald-50",
                  "bg-amber-50",
                ].map((color) => (
                  <button
                    key={color}
                    onClick={() => setAccentColor(color)}
                    className={`w-8 h-8 rounded-full border-2 ${color} ${accentColor === color ? "border-stone-900" : "border-transparent hover:border-stone-300"}`}
                  />
                ))}
              </div>
            </section>
          </div>

          <div className="p-4 border-t border-stone-200 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 mt-auto flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => handleExportClick("share")}
              disabled={exporting}
              className="flex-1 py-3 bg-stone-900 text-white rounded-xl font-medium hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {exporting && exportAction === "share" ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Preparing Card...
                </>
              ) : (
                <>
                  <Share2 className="w-5 h-5" /> Share Card
                </>
              )}
            </button>
            <button
              onClick={() => handleExportClick("download")}
              disabled={exporting}
              className="flex-1 py-3 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 text-stone-900 dark:text-stone-100 rounded-xl font-medium hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {exporting && exportAction === "download" ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" /> Preparing Card...
                </>
              ) : (
                <>
                  <Download className="w-5 h-5" /> Download PNG
                </>
              )}
            </button>
          </div>
        </div>

        {/* Live Preview Area */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 flex items-center justify-center bg-stone-100 dark:bg-stone-800 min-w-0">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-[400px] shadow-2xl rounded-2xl overflow-hidden bg-white dark:bg-[#262626] shrink-0"
          >
            {/* Ensure the wrapper sets a fixed aspect ratio context for html2canvas to capture consistently */}
            <div className="w-full relative shrink-0">
              <CardRenderer
                ref={cardRef}
                template={template}
                data={cardData}
                showDate={showDate}
                showEmotion={showEmotion}
                showAttribution={showAttribution}
                accentColor={accentColor}
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* Custom Privacy Confirmation Modal */}
      {showPrivacyConfirm && (
        <div className="fixed inset-0 z-50 bg-stone-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-[#262626] rounded-2xl p-6 max-w-sm w-full shadow-2xl"
          >
            <h3 className="text-xl font-serif text-stone-900 dark:text-stone-100 mb-3">
              {exportAction === "share"
                ? "Review & Share"
                : "Review & Download"}
            </h3>
            <p className="text-stone-600 dark:text-stone-300 leading-relaxed mb-6">
              This card contains content from your private journal.
              {exportAction === "share"
                ? " Review what you're sharing before sending it to another app. Proceed?"
                : " Review what you're saving before downloading it to your device. Proceed?"}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setShowPrivacyConfirm(false);
                  setExportAction(null);
                }}
                className="px-4 py-2 font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={executeExport}
                className="px-4 py-2 bg-stone-900 text-white font-medium rounded-lg hover:bg-stone-800 transition-colors"
              >
                Proceed
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AppLayout>
  );
}
