import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import AppLayout from "../components/layout/AppLayout";
import {
  Sparkles,
  ArrowRight,
  Loader2,
  FileText,
  ChevronRight,
  MessageSquare,
  Image as ImageIcon,
} from "lucide-react";
import { useNavigate } from "react-router";
import {
  intelligenceService,
  PastSelfResponse,
} from "../services/intelligence.service";

const SUGGESTED_QUESTIONS = [
  "What was on my mind recently?",
  "What have I been working toward?",
  "What kept coming up in my entries?",
  "When did I last feel excited about something?",
];

export default function AskMyPastSelf() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [question, setQuestion] = useState("");
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<PastSelfResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [askedQuestion, setAskedQuestion] = useState("");

  const handleAsk = async (q: string) => {
    if (!q.trim() || !user) return;

    setQuestion(q);
    setAskedQuestion(q);
    setProcessing(true);
    setError(null);
    setResult(null);

    try {
      const idToken = await user.getIdToken();
      const res = await intelligenceService.askMyPastSelf(user.uid, q, idToken);
      setResult(res);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to consult your journal.");
    } finally {
      setProcessing(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(question);
  };

  const handleSourceClick = (entryId: string) => {
    navigate(`/entry/${entryId}`);
  };

  return (
    <AppLayout onCreateEntry={() => navigate("/dashboard")}>
      <header className="bg-[#FAF9F7] dark:bg-[#1A1A1A] sticky top-0 z-10 px-6 py-4 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 md:pl-16">
        <h2 className="text-xl font-serif text-stone-900 dark:text-stone-100 ">
          Ask My Past Self
        </h2>
      </header>

      <div className="flex-1 overflow-auto p-6 md:p-10 lg:p-12 bg-[#FAF9F7] dark:bg-[#1A1A1A] min-h-[calc(100vh-73px)]">
        <div className="max-w-3xl w-full mx-auto space-y-10">
          <div className="flex flex-col items-center text-center mb-12">
            <div className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 p-4 rounded-full mb-6 shadow-sm">
              <Sparkles className="w-8 h-8 text-stone-400 dark:text-stone-500 " />
            </div>
            <h1 className="font-serif text-4xl md:text-5xl font-medium text-stone-900 dark:text-stone-100 tracking-tight mb-4">
              Ask My Past Self
            </h1>
            <p className="text-stone-500 dark:text-stone-400 text-lg">
              Consult your journal history for insights and memories.
            </p>
          </div>

          <form onSubmit={handleFormSubmit} className="relative group">
            <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
              <MessageSquare className="w-5 h-5 text-stone-400 dark:text-stone-500 group-focus-within:text-stone-900 dark:group-focus-within:text-stone-100 transition-colors" />
            </div>
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="What do you want to remember?"
              className="w-full pl-14 pr-16 py-4 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-full shadow-sm focus:ring-2 focus:ring-stone-200 focus:border-stone-300 outline-none transition-all text-stone-700 dark:text-stone-300 placeholder-stone-400 dark:placeholder-stone-500 text-lg"
              disabled={processing}
            />
            <button
              type="submit"
              disabled={!question.trim() || processing}
              className="absolute inset-y-2 right-2 px-4 bg-stone-900 hover:bg-stone-800 disabled:bg-stone-200 disabled:text-stone-400 text-white rounded-full flex items-center justify-center transition-colors"
            >
              {processing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <ArrowRight className="w-5 h-5" />
              )}
            </button>
          </form>

          {!processing && !result && !error && (
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 pt-8">
              <h3 className="text-xs font-semibold text-stone-400 dark:text-stone-500 uppercase tracking-widest mb-6 text-center">
                Suggested questions
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {SUGGESTED_QUESTIONS.map((sq, i) => (
                  <button
                    key={i}
                    onClick={() => handleAsk(sq)}
                    className="text-left px-6 py-5 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-2xl hover:border-stone-300 hover:shadow-md transition-all text-sm text-stone-600 dark:text-stone-300 flex justify-between items-center group"
                  >
                    <span className="leading-relaxed">{sq}</span>
                    <ChevronRight className="w-4 h-4 text-stone-300 dark:text-stone-600 group-hover:text-stone-600 dark:group-hover:text-stone-300 transition-colors flex-shrink-0 ml-4" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl border border-red-100 animate-in fade-in slide-in-from-bottom-4 text-center">
              {error}
            </div>
          )}

          {result && (
            <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500 pt-8">
              <div className="bg-white dark:bg-[#262626] p-8 md:p-10 rounded-3xl border border-stone-200 dark:border-stone-800 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-stone-100 to-transparent" />

                <h3 className="text-xl font-serif text-stone-900 dark:text-stone-100 mb-6 pb-6 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
                  <span className="pr-4">{askedQuestion}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        if (!result) return;
                        navigate("/life-cards", {
                          state: {
                            cardData: {
                              title: askedQuestion.toUpperCase(),
                              text: result.answer,
                              sourceAttribution: "— Ask My Past Self",
                            },
                            template: "classic",
                          },
                        });
                      }}
                      className="p-2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 bg-stone-50 dark:bg-stone-900 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-xl transition-colors"
                      title="Create Life Card"
                    >
                      <ImageIcon className="w-4 h-4" />
                    </button>
                    <span
                      className={`text-xs px-3 py-1.5 rounded-full uppercase tracking-wider font-semibold ${
                        result.confidence === "high"
                          ? "bg-green-100 text-green-700"
                          : result.confidence === "medium"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-stone-100 dark:bg-stone-800 text-stone-600 dark:text-stone-300 "
                      }`}
                    >
                      {result.confidence}
                    </span>
                  </div>
                </h3>

                <div className="prose prose-stone dark:prose-invert max-w-none text-stone-700 dark:text-stone-300 leading-relaxed whitespace-pre-wrap">
                  {result.answer}
                </div>
              </div>

              {result.sources && result.sources.length > 0 && (
                <div className="pt-8">
                  <h3 className="text-xs font-semibold text-stone-400 dark:text-stone-500 uppercase tracking-widest mb-6">
                    From your journal
                  </h3>
                  <div className="grid grid-cols-1 gap-4">
                    {result.sources.map((source, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSourceClick(source.entryId)}
                        className="text-left bg-white dark:bg-[#262626] p-6 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-stone-300 hover:shadow-md transition-all duration-200 group flex items-start gap-5"
                      >
                        <div className="bg-[#FAF9F7] dark:bg-[#1A1A1A] p-3 rounded-xl border border-stone-100 dark:border-stone-800 group-hover:bg-stone-50 transition-colors shrink-0">
                          <FileText className="w-5 h-5 text-stone-400 dark:text-stone-500 " />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline justify-between gap-2 mb-2">
                            <h4 className="font-serif text-lg text-stone-900 dark:text-stone-100 truncate">
                              {source.title || "Untitled Entry"}
                            </h4>
                            <span className="text-xs font-medium uppercase tracking-wider text-stone-400 dark:text-stone-500 shrink-0">
                              {source.date}
                            </span>
                          </div>
                          <p className="text-sm text-stone-600 dark:text-stone-300 line-clamp-2 leading-relaxed italic">
                            "{source.excerpt}"
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
