import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../lib/firebase";
import { doc, getDoc, updateDoc, serverTimestamp } from "firebase/firestore";
import { Entry, Message, Attachment } from "../types";
import {
  ArrowLeft,
  Send,
  Sparkles,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  Star,
  Archive,
  Trash2,
  Image as ImageIcon,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { streamGeminiChat } from "../services/ai.service";
import RichTextEditor from "../components/editor/RichTextEditor";
import AttachmentsList from "../components/attachments/AttachmentsList";
import DrawingCanvas from "../components/editor/DrawingCanvas";
import { PenTool, Type } from "lucide-react";
import { ErrorToast } from "../components/ui/Toast";

export default function JournalEntry() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [entry, setEntry] = useState<Entry | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [plainTextContent, setPlainTextContent] = useState("");
  const [status, setStatus] = useState<"active" | "archived" | "bin">("active");
  const [priority, setPriority] = useState(false);
  const [drawingData, setDrawingData] = useState("");
  const [mode, setMode] = useState<"text" | "drawing">("text");
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [aiPanelOpen, setAiPanelOpen] = useState(false);
  const [aiInput, setAiInput] = useState("");

  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!user || !id) return;

    const fetchEntry = async () => {
      try {
        const docRef = doc(db, "users", user.uid, "entries", id);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data() as Entry;
          setEntry({ id: docSnap.id, ...data });
          setTitle(data.title || "");
          setContent(data.content || "");
          setPlainTextContent(data.content || ""); // Assume plain at first, TipTap updates it
          setStatus(data.status || "active");
          setPriority(data.priority || false);
          setDrawingData(data.drawingData || "");
          setAttachments(data.attachments || []);

          // Auto-open AI panel if there are existing messages
          if (data.messages && data.messages.length > 0) {
            setAiPanelOpen(true);
          }
        } else {
          navigate("/dashboard");
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchEntry();
  }, [id, user, navigate]);

  useEffect(() => {
    if (aiPanelOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [entry?.messages, aiPanelOpen, generating]);

  // Debounced Save for Document Content
  const saveDocument = useCallback(
    async (
      newTitle: string,
      newContent: string,
      newStatus: string,
      newPriority: boolean,
      newAttachments: Attachment[],
      newDrawingData: string,
    ) => {
      if (!user || !id) return;
      setSaving(true);
      try {
        const docRef = doc(db, "users", user.uid, "entries", id);
        await updateDoc(docRef, {
          title: newTitle,
          content: newContent,
          status: newStatus,
          priority: newPriority,
          drawingData: newDrawingData,
          attachments: newAttachments,
          updatedAt: serverTimestamp(),
        });
        setEntry((prev) =>
          prev
            ? {
                ...prev,
                title: newTitle,
                content: newContent,
                status: newStatus as any,
                priority: newPriority,
                attachments: newAttachments,
              }
            : null,
        );
      } catch (err) {
        console.error("Save error:", err);
      } finally {
        setSaving(false);
      }
    },
    [user, id],
  );

  const handleContentChange = (html: string, text: string) => {
    setContent(html);
    setPlainTextContent(text);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(
      () => saveDocument(title, html, status, priority, attachments, drawingData),
      1000,
    );
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setTitle(val);
    if (saveTimeoutRef.current) clearTimeout(saveTimeoutRef.current);
    saveTimeoutRef.current = setTimeout(
      () => saveDocument(val, content, status, priority, attachments, drawingData),
      1000,
    );
  };

  const handleAttachmentsChange = (newAttachments: Attachment[]) => {
    setAttachments(newAttachments);
    saveDocument(title, content, status, priority, newAttachments, drawingData);
  };

  const handleTogglePriority = () => {
    const newPriority = !priority;
    setPriority(newPriority);
    saveDocument(title, content, status, newPriority, attachments, drawingData);
  };

  const handleToggleArchive = () => {
    const newStatus = status === "archived" ? "active" : "archived";
    setStatus(newStatus);
    saveDocument(title, content, newStatus, priority, attachments, drawingData);
  };

  const handleToggleBin = () => {
    const newStatus = status === "bin" ? "active" : "bin";
    setStatus(newStatus);
    saveDocument(title, content, newStatus, priority, attachments, drawingData);
    if (newStatus === "bin") {
      navigate("/dashboard"); // Exit if trashed
    }
  };

  const handleAiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiInput.trim() || !user || !id || !entry || generating) return;

    const userMessage = aiInput.trim();
    setAiInput("");
    setGenerating(true);
    setAiPanelOpen(true);

    const updatedMessages: Message[] = [
      ...(entry.messages || []),
      { role: "user", parts: [{ text: userMessage }] },
    ];

    setEntry({ ...entry, messages: updatedMessages });

    try {
      const docRef = doc(db, "users", user.uid, "entries", id);
      await updateDoc(docRef, {
        messages: updatedMessages,
        updatedAt: serverTimestamp(),
      });

      // Prepare context for Gemini.
      // We pass the document content as context, but only save the chat to the DB array.
      const historyForGemini = (entry.messages || []).map((msg) => ({
        role: msg.role === "model" ? "model" : "user",
        parts: [...msg.parts],
      }));

      const contextPrompt = `--- CURRENT JOURNAL ENTRY ---\n${title}\n${plainTextContent}\n--------------------------\n\nUser asks: ${userMessage}`;

      let currentModelText = "";
      setEntry((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: [
            ...updatedMessages,
            { role: "model", parts: [{ text: "" }] },
          ],
        };
      });

      await streamGeminiChat(
        contextPrompt, // Send the contextualized prompt to backend
        historyForGemini,
        (chunk) => {
          currentModelText += chunk;
          setEntry((prev) => {
            if (!prev) return prev;
            const newMessages = [...prev.messages];
            newMessages[newMessages.length - 1] = {
              role: "model",
              parts: [{ text: currentModelText }],
            };
            return { ...prev, messages: newMessages };
          });
        },
        async () => {
          const finalMessages: Message[] = [
            ...updatedMessages,
            { role: "model", parts: [{ text: currentModelText }] },
          ];
          await updateDoc(docRef, {
            messages: finalMessages,
            updatedAt: serverTimestamp(),
          });
          setGenerating(false);
        },
        (error) => {
          console.error(error);
          setErrorMessage(
            "Something went wrong interacting with Gemini. Please try again.",
          );
          setEntry((prev) =>
            prev ? { ...prev, messages: updatedMessages } : null,
          );
          setGenerating(false);
        },
      );
    } catch (error) {
      console.error(error);
      setErrorMessage(
        "Something went wrong interacting with Firestore. Please try again.",
      );
      setEntry((prev) =>
        prev ? { ...prev, messages: prev.messages.slice(0, -1) } : null,
      );
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white dark:bg-[#262626] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-stone-400 dark:text-stone-500 " />
      </div>
    );
  }

  return (
    <div className="h-screen bg-white dark:bg-[#262626] flex flex-col md:flex-row overflow-hidden">
      <ErrorToast
        message={errorMessage}
        onClose={() => setErrorMessage(null)}
      />
      {/* Main Journal Editor */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${aiPanelOpen ? "md:mr-80 lg:mr-96" : ""}`}
      >
        <header className="bg-white dark:bg-[#262626] px-4 md:px-8 py-4 flex items-center justify-between border-b border-stone-100 dark:border-stone-800 flex-shrink-0 md:pl-16">
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/dashboard")}
              className="p-2 -ml-2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 rounded-lg transition-colors"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="text-xs text-stone-400 dark:text-stone-500 flex items-center gap-2">
              {saving ? (
                <span className="flex items-center gap-1">
                  <Loader2 className="w-3 h-3 animate-spin" /> Saving
                </span>
              ) : (
                <span>Saved</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={handleTogglePriority}
              className={`p-2 rounded-lg transition-colors ${priority ? "text-[#D4AF37] dark:text-amber-400 bg-amber-50/50 dark:bg-amber-900/20" : "text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 "}`}
              title="Priority"
            >
              <Star className={`w-4 h-4 ${priority ? "fill-current" : ""}`} />
            </button>
            <button
              onClick={handleToggleArchive}
              className={`p-2 rounded-lg transition-colors ${status === "archived" ? "text-stone-700 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 " : "text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 "}`}
              title="Archive"
            >
              <Archive className="w-4 h-4" />
            </button>
            <button
              onClick={handleToggleBin}
              className="p-2 text-stone-400 dark:text-stone-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
              title="Move to Trash"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (!entry) return;
                const cleanText = plainTextContent.trim();
                const shortText =
                  cleanText.length > 200
                    ? cleanText.substring(0, 200) + "..."
                    : cleanText;
                navigate("/life-cards", {
                  state: {
                    cardData: {
                      title: title || "Untitled Entry",
                      text: shortText,
                      date: entry.createdAt
                        ?.toDate()
                        .toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "long",
                          day: "numeric",
                        }),
                      emotion: entry.category || undefined,
                      sourceAttribution: "— From My Journal",
                    },
                    template: "classic",
                  },
                });
              }}
              className="p-2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-50 dark:hover:bg-stone-800 rounded-lg transition-colors"
              title="Create Life Card"
            >
              <ImageIcon className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-stone-200 dark:bg-stone-800 mx-1"></div>
            <button
              onClick={() => setAiPanelOpen(!aiPanelOpen)}
              className={`p-2.5 rounded-xl transition-colors flex items-center gap-2 ${aiPanelOpen ? "bg-stone-900 text-white shadow-sm" : "text-stone-600 dark:text-stone-300 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 hover:bg-stone-50 dark:hover:bg-stone-800 shadow-sm"}`}
            >
              <Sparkles className="w-4 h-4" />
              <span className="text-sm font-medium hidden sm:block">
                Intelligence
              </span>
              {aiPanelOpen ? (
                <PanelRightClose className="w-4 h-4 ml-1 opacity-50 hidden sm:block" />
              ) : (
                <PanelRightOpen className="w-4 h-4 ml-1 opacity-50 hidden sm:block" />
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 md:px-12 py-10 scrollbar-hide bg-white dark:bg-[#262626] ">
          <div className="max-w-3xl mx-auto h-full flex flex-col">
            <input
              type="text"
              value={title}
              onChange={handleTitleChange}
              className="text-4xl md:text-5xl font-serif text-stone-900 dark:text-stone-100 bg-transparent border-none focus:outline-none focus:ring-0 w-full mb-6 placeholder:text-stone-300 dark:placeholder:text-stone-500 font-medium tracking-tight"
              placeholder="Entry Title"
            />

            <RichTextEditor
              key={id}
              content={content}
              onChange={handleContentChange}
              placeholder="Start writing..."
            />

            {user && id && (
              <div className="mt-8 pt-8 border-t border-stone-100 dark:border-stone-800 ">
                <AttachmentsList
                  attachments={attachments}
                  userId={user.uid}
                  entryId={id}
                  onUpdate={handleAttachmentsChange}
                />
              </div>
            )}
          </div>
        </main>
      </div>

      {/* AI Intelligence Side Panel */}
      <div
        className={`
 fixed inset-y-0 right-0 z-30 w-full md:w-80 lg:w-96 bg-[#FAF9F7] dark:bg-[#1A1A1A] border-l border-stone-200 dark:border-stone-800 shadow-2xl md:shadow-none flex flex-col transition-transform duration-300 ease-in-out
 ${aiPanelOpen ? "translate-x-0" : "translate-x-full"}
 `}
      >
        <div className="px-5 py-4 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 bg-[#FAF9F7] dark:bg-[#1A1A1A] ">
          <div className="flex items-center gap-2 text-stone-900 dark:text-stone-100 font-serif text-lg">
            <Sparkles className="w-4 h-4 text-stone-400 dark:text-stone-500 " />
            AI Assistant
          </div>
          <button
            onClick={() => setAiPanelOpen(false)}
            className="p-2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-200/50 rounded-lg md:hidden"
          >
            <PanelRightClose className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {(!entry?.messages || entry.messages.length === 0) && (
            <div className="text-center py-12 text-stone-500 dark:text-stone-400 text-sm max-w-[240px] mx-auto">
              <div className="w-12 h-12 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Sparkles className="w-5 h-5 text-stone-400 dark:text-stone-500 " />
              </div>
              <p className="leading-relaxed">
                Ask Gemini to summarize, reflect, or brainstorm based on your
                journal entry.
              </p>
            </div>
          )}

          {entry?.messages?.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl p-4 text-sm ${
                  msg.role === "user"
                    ? "bg-stone-900 text-stone-100 rounded-br-sm shadow-sm"
                    : "bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 text-stone-800 dark:text-stone-200 rounded-bl-sm shadow-sm"
                }`}
              >
                <div
                  className={`prose prose-sm max-w-none ${msg.role === "user" ? "prose-invert" : "prose-stone dark:prose-invert"}`}
                >
                  <ReactMarkdown>{msg.parts[0].text}</ReactMarkdown>
                </div>
              </div>
            </div>
          ))}

          {generating && (
            <div className="flex justify-start">
              <div className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-2xl rounded-bl-sm p-4 flex items-center gap-3 shadow-sm">
                <Loader2 className="w-4 h-4 animate-spin text-stone-400 dark:text-stone-500 " />
                <span className="text-sm text-stone-500 dark:text-stone-400 font-medium">
                  Thinking...
                </span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 bg-[#FAF9F7] dark:bg-[#1A1A1A] border-t border-stone-200 dark:border-stone-800 ">
          <form onSubmit={handleAiSubmit} className="relative">
            <input
              type="text"
              value={aiInput}
              onChange={(e) => setAiInput(e.target.value)}
              placeholder="Ask about your entry..."
              disabled={generating}
              className="w-full bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-full pl-5 pr-12 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-stone-200 focus:border-stone-300 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 shadow-sm transition-all"
            />
            <button
              type="submit"
              disabled={!aiInput.trim() || generating}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 p-2 disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Mobile Backdrop for AI Panel */}
      {aiPanelOpen && (
        <div
          className="fixed inset-0 bg-stone-900/20 backdrop-blur-sm z-20 md:hidden transition-opacity"
          onClick={() => setAiPanelOpen(false)}
        />
      )}
    </div>
  );
}
