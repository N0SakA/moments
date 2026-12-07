import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import {
  intelligenceService,
  MemoryLensResponse,
  MemoryLensMode,
} from "../services/intelligence.service";
import AppLayout from "../components/layout/AppLayout";
import {
  Loader2,
  ArrowRight,
  BookOpen,
  Clock,
  Network,
  AlertCircle,
  ChevronRight,
  FileText,
  Image as ImageIcon,
} from "lucide-react";
import { motion } from "motion/react";

const LENS_MODES: {
  id: MemoryLensMode;
  label: string;
  question: string;
  icon: any;
}[] = [
  {
    id: "what_changed",
    label: "What Changed",
    question: "What has changed recently?",
    icon: Clock,
  },
  {
    id: "recurring_themes",
    label: "Recurring Themes",
    question: "What keeps coming up in my journal?",
    icon: Network,
  },
  {
    id: "then_vs_now",
    label: "Then vs Now",
    question: "How have my thoughts about a project changed?",
    icon: ArrowRight,
  },
  {
    id: "unresolved_threads",
    label: "Unresolved",
    question: "What am I still trying to figure out?",
    icon: AlertCircle,
  },
];

export default function MemoryLens() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<MemoryLensMode | null>(null);
  const [customQuestion, setCustomQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MemoryLensResponse | null>(null);

  const handleExplore = async (
    selectedMode: MemoryLensMode,
    questionOverride?: string,
  ) => {
    if (!user) return;

    setMode(selectedMode);
    setIsLoading(true);
    setError(null);
    setResult(null);

    const activeQuestion =
      questionOverride ||
      customQuestion ||
      LENS_MODES.find((m) => m.id === selectedMode)?.question ||
      "Analyze my journal.";

    try {
      const token = await user.getIdToken();
      const response = await intelligenceService.memoryLens(
        user.uid,
        activeQuestion,
        selectedMode,
        token,
      );
      setResult(response);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process Memory Lens request.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setResult(null);
    setMode(null);
    setCustomQuestion("");
    setError(null);
  };

  return (
    <AppLayout>
      <header className="bg-[#FAF9F7] dark:bg-[#1A1A1A] sticky top-0 z-10 px-6 py-4 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 md:pl-16">
        <h2 className="text-xl font-serif text-stone-900 dark:text-stone-100 ">
          Memory Lens
        </h2>
      </header>

      <div className="flex-1 overflow-auto p-6 md:p-10 lg:p-12 bg-[#FAF9F7] dark:bg-[#1A1A1A] min-h-[calc(100vh-73px)]">
        <div className="max-w-4xl mx-auto space-y-10">
          {/* Header */}
          <div className="flex flex-col items-center text-center mb-12">
            <div className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 p-4 rounded-full mb-6 shadow-sm">
              <Network className="w-8 h-8 text-stone-400 dark:text-stone-500 " />
            </div>
            <h1 className="font-serif text-4xl md:text-5xl font-medium text-stone-900 dark:text-stone-100 tracking-tight mb-4">
              Memory Lens
            </h1>
            <p className="text-stone-500 dark:text-stone-400 text-lg">
              See what has changed in your story.
            </p>
          </div>

          {!result && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-3xl p-8 md:p-10 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-stone-100 to-transparent" />

                <h2 className="text-xl font-serif text-stone-900 dark:text-stone-100 mb-8">
                  What would you like to explore?
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {LENS_MODES.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => handleExplore(m.id, m.question)}
                      className="flex items-start gap-5 p-6 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-stone-300 hover:shadow-md transition-all text-left group bg-white dark:bg-[#262626] "
                    >
                      <div className="p-3 bg-[#FAF9F7] dark:bg-[#1A1A1A] rounded-xl border border-stone-100 dark:border-stone-800 text-stone-600 dark:text-stone-300 group-hover:text-stone-900 dark:group-hover:text-stone-100 dark:hover:text-stone-100 transition-colors">
                        <m.icon className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="font-serif text-lg text-stone-900 dark:text-stone-100 mb-1">
                          {m.label}
                        </h3>
                        <p className="text-sm text-stone-500 dark:text-stone-400 leading-relaxed">
                          {m.question}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="mt-10 pt-10 border-t border-stone-100 dark:border-stone-800 ">
                  <label className="block text-sm font-semibold text-stone-700 dark:text-stone-300 uppercase tracking-widest mb-4">
                    Or ask a specific comparative question:
                  </label>
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={customQuestion}
                      onChange={(e) => setCustomQuestion(e.target.value)}
                      placeholder="e.g. How has my approach to work changed?"
                      className="flex-1 px-5 py-3 bg-[#FAF9F7] dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-full focus:outline-none focus:ring-2 focus:ring-stone-200 focus:border-stone-300 transition-all text-stone-700 dark:text-stone-300"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && customQuestion.trim()) {
                          handleExplore("what_changed", customQuestion);
                        }
                      }}
                    />
                    <button
                      onClick={() =>
                        handleExplore("what_changed", customQuestion)
                      }
                      disabled={!customQuestion.trim()}
                      className="px-8 py-3 bg-stone-900 text-white rounded-full hover:bg-stone-800 disabled:opacity-50 transition-colors font-medium"
                    >
                      Explore
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {isLoading && (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-stone-400 dark:text-stone-500 mb-4" />
              <p className="text-stone-500 dark:text-stone-400 animate-pulse">
                Analyzing journal timeline...
              </p>
            </div>
          )}

          {error && (
            <div className="bg-red-50 dark:bg-red-900/30 border border-red-100 dark:border-red-900/50 text-red-600 dark:text-red-400 p-4 rounded-lg mb-6">
              {error}
              <button
                onClick={handleReset}
                className="block mt-2 text-sm font-medium underline"
              >
                Try again
              </button>
            </div>
          )}

          {result && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-12 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 p-8 md:p-12 rounded-3xl shadow-sm relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-stone-100 to-transparent" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 border-b border-stone-100 dark:border-stone-800 pb-8">
                <div>
                  <span className="text-xs font-semibold tracking-widest text-stone-400 dark:text-stone-500 uppercase mb-3 block">
                    Memory Lens Analysis
                  </span>
                  <h2 className="text-3xl font-serif text-stone-900 dark:text-stone-100 tracking-tight">
                    {result.title}
                  </h2>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <button
                    onClick={() => {
                      // Extract parts for reflection template if available
                      let earlier = "",
                        later = "",
                        change = "";
                      if (result.insights) {
                        const getByLabel = (labels: string[]) =>
                          result.insights?.find((i) =>
                            labels.includes(i.label.toLowerCase()),
                          )?.text;
                        earlier = getByLabel(["earlier", "before"]) || "";
                        later =
                          getByLabel(["later", "more recently", "recent"]) ||
                          "";
                        change =
                          getByLabel([
                            "what changed",
                            "change",
                            "shift",
                            "insight",
                          ]) || "";
                      }

                      navigate("/life-cards", {
                        state: {
                          cardData: {
                            title: result.title,
                            text: result.summary,
                            earlier,
                            later,
                            change,
                            sourceAttribution: "— Memory Lens",
                          },
                          template:
                            mode === "then_vs_now" || mode === "what_changed"
                              ? "reflection"
                              : "classic",
                        },
                      });
                    }}
                    className="px-5 py-2.5 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-[#FAF9F7] dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 hover:border-stone-300 rounded-full transition-colors flex items-center gap-2"
                  >
                    <ImageIcon className="w-4 h-4" /> Create Card
                  </button>
                  <button
                    onClick={handleReset}
                    className="px-5 py-2.5 text-sm font-medium text-white hover:bg-stone-800 bg-stone-900 rounded-full transition-colors"
                  >
                    New Analysis
                  </button>
                </div>
              </div>

              {/* Main Summary */}
              <div className="text-lg text-stone-700 dark:text-stone-300 leading-relaxed">
                {result.summary}
              </div>

              {/* Confidence Warning */}
              {result.confidence === "low" && (
                <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-900/50 rounded-2xl p-5 text-amber-800 dark:text-amber-400 text-sm flex items-start gap-4 shadow-sm">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-amber-600" />
                  <p className="leading-relaxed">
                    <strong>Insufficient Evidence:</strong> There is not enough
                    journal history to confidently establish a pattern or
                    determine how this changed over time.
                  </p>
                </div>
              )}

              {/* Insights (Earlier / Later / What Changed) */}
              {result.insights && result.insights.length > 0 && (
                <div className="grid md:grid-cols-3 gap-6 pt-6">
                  {result.insights.map((insight, idx) => (
                    <div
                      key={idx}
                      className="bg-[#FAF9F7] dark:bg-[#1A1A1A] p-6 rounded-2xl border border-stone-100 dark:border-stone-800 shadow-sm relative"
                    >
                      <span className="absolute -left-px top-6 w-1 h-6 rounded-r-full bg-stone-300" />
                      <h4 className="text-xs font-bold uppercase tracking-widest text-stone-400 dark:text-stone-500 mb-3">
                        {insight.label}
                      </h4>
                      <p className="text-stone-800 dark:text-stone-200 leading-relaxed text-sm">
                        {insight.text}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {/* Themes */}
              {result.themes && result.themes.length > 0 && (
                <div className="pt-8">
                  <h3 className="text-xs font-semibold text-stone-400 dark:text-stone-500 uppercase tracking-widest mb-6">
                    Recurring Themes
                  </h3>
                  <div className="grid gap-6 md:grid-cols-2">
                    {result.themes.map((theme, idx) => (
                      <div
                        key={idx}
                        className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-2xl p-6 shadow-sm hover:shadow-md transition-shadow"
                      >
                        <div className="flex justify-between items-start mb-3">
                          <h4 className="font-serif text-lg text-stone-900 dark:text-stone-100 ">
                            {theme.name}
                          </h4>
                          <span className="text-xs font-medium bg-[#FAF9F7] dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 text-stone-600 dark:text-stone-300 px-3 py-1.5 rounded-full uppercase tracking-wider">
                            {theme.entryCount} entries
                          </span>
                        </div>
                        <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
                          {theme.description}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Sources */}
              {result.sources && result.sources.length > 0 && (
                <div className="border-t border-stone-100 dark:border-stone-800 pt-10 mt-12">
                  <h3 className="text-xs font-semibold text-stone-400 dark:text-stone-500 uppercase tracking-widest mb-6">
                    Supporting Evidence
                  </h3>
                  <div className="grid gap-4">
                    {result.sources.map((source, idx) => (
                      <button
                        key={idx}
                        onClick={() => navigate(`/entry/${source.entryId}`)}
                        className="text-left bg-[#FAF9F7] dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 hover:border-stone-300 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all group flex items-start gap-5"
                      >
                        <div className="bg-white dark:bg-[#262626] p-3 rounded-xl border border-stone-100 dark:border-stone-800 group-hover:bg-stone-50 transition-colors shrink-0">
                          <FileText className="w-5 h-5 text-stone-400 dark:text-stone-500 " />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 mb-2">
                            <h4 className="font-serif text-lg text-stone-900 dark:text-stone-100 truncate">
                              {source.title}
                            </h4>
                            <span className="text-xs font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500 shrink-0">
                              {source.date}
                            </span>
                          </div>
                          <p className="text-sm text-stone-600 dark:text-stone-300 italic leading-relaxed mb-3">
                            "{source.excerpt}"
                          </p>
                          <div className="flex items-center text-xs font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500 group-hover:text-stone-900 dark:group-hover:text-stone-100 dark:hover:text-stone-100 transition-colors">
                            View Entry <ChevronRight className="w-4 h-4 ml-1" />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
