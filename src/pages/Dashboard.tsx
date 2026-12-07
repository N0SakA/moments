import { useEffect, useState, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { db } from "../lib/firebase";
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  addDoc,
  serverTimestamp,
} from "firebase/firestore";
import { useNavigate, useSearchParams } from "react-router";
import { Entry } from "../types";
import { Search, Clock, Star, FileText, Plus, Mic, RefreshCw, Trash } from "lucide-react";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { deleteAttachmentFile } from "../services/attachment.service";
import { deleteDoc, doc, updateDoc } from "firebase/firestore";
import AppLayout from "../components/layout/AppLayout";
import { stripHtml } from "../utils/stringUtils";

export default function Dashboard() {
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const filterType = searchParams.get("filter") || "active";

  const [entries, setEntries] = useState<Entry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [entryToDelete, setEntryToDelete] = useState<Entry | null>(null);
  const [deleteInput, setDeleteInput] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;

    const entriesRef = collection(db, "users", user.uid, "entries");
    const q = query(entriesRef, orderBy("updatedAt", "desc"), limit(100));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Entry[];
      setEntries(docs);
    });

    return () => unsubscribe();
  }, [user]);

  const handleCreateEntry = async () => {
    if (!user || creating) return;
    setCreating(true);
    try {
      const entriesRef = collection(db, "users", user.uid, "entries");
      const newEntry = await addDoc(entriesRef, {
        userId: user.uid,
        title: "",
        content: "",
        status: "active",
        priority: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        messages: [],
      });
      navigate(`/entry/${newEntry.id}`);
    } catch (error) {
      console.error("Error creating entry:", error);
      setCreating(false);
    }
  };

  const filteredEntries = useMemo(() => {
    return entries.filter((entry) => {
      // Status filtering (legacy entries without status are treated as 'active')
      const status = entry.status || "active";
      if (filterType === "active" && status !== "active") return false;
      if (filterType === "archive" && status !== "archived") return false;
      if (filterType === "bin" && status !== "bin") return false;
      if (filterType === "priority" && (!entry.priority || status === "bin"))
        return false;

      // Search filtering
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = entry.title?.toLowerCase().includes(query);
        const textContent = entry.content
          ? stripHtml(entry.content).toLowerCase()
          : "";
        const matchesContent = textContent.includes(query);
        const matchesLegacy = entry.messages?.[0]?.parts[0]?.text
          .toLowerCase()
          .includes(query);
        return matchesTitle || matchesContent || matchesLegacy;
      }
      return true;
    });
  }, [entries, filterType, searchQuery]);

  const getFilterTitle = () => {
    switch (filterType) {
      case "priority":
        return "Priority Notes";
      case "archive":
        return "Archive";
      case "bin":
        return "Trash";
      default:
        return "Your Journal";
    }
  };

  
  const handleRestore = async (e: React.MouseEvent, entry: Entry) => {
    e.stopPropagation();
    if (!user) return;
    try {
      const docRef = doc(db, "users", user.uid, "entries", entry.id);
      await updateDoc(docRef, { status: "active", updatedAt: serverTimestamp() });
    } catch (err) {
      console.error("Failed to restore", err);
    }
  };

  const handleDeleteForever = async () => {
    if (!user || !entryToDelete) return;
    setDeleting(true);
    try {
      if (entryToDelete.attachments && entryToDelete.attachments.length > 0) {
        for (const att of entryToDelete.attachments) {
          await deleteAttachmentFile(att.storagePath).catch(console.error);
        }
      }
      const docRef = doc(db, "users", user.uid, "entries", entryToDelete.id);
      await deleteDoc(docRef);
      setEntryToDelete(null);
      setDeleteInput("");
    } catch (err) {
      console.error("Failed to delete", err);
    } finally {
      setDeleting(false);
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const displayName =
    profile?.displayName?.split(" ")[0] ||
    user?.displayName?.split(" ")[0] ||
    "there";

  return (
    <AppLayout onCreateEntry={handleCreateEntry}>
      <header className="bg-[#FAF9F7] dark:bg-[#1A1A1A] sticky top-0 z-10 px-6 py-4 flex items-center justify-between border-b border-stone-200 dark:border-stone-800 md:pl-16">
        <h2 className="text-xl font-serif text-stone-900 dark:text-stone-100 ">
          {getFilterTitle()}
        </h2>

        <div className="relative max-w-xs w-full hidden sm:block">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500 " />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-full text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 focus:border-stone-300 transition-shadow outline-none"
          />
        </div>
      </header>

      <main className="flex-1 overflow-auto p-6 md:p-10 lg:p-12 bg-[#FAF9F7] dark:bg-[#1A1A1A] min-h-[calc(100vh-73px)]">
        {filterType === "active" && !searchQuery && (
          <div className="mb-12 max-w-4xl">
            <h1 className="text-4xl md:text-5xl font-serif text-stone-900 dark:text-stone-100 mb-4 tracking-tight">
              {getGreeting()}, {displayName}.
            </h1>
            <p className="text-lg text-stone-600 dark:text-stone-300 mb-8 font-light">
              What is on your mind today?
            </p>

            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={handleCreateEntry}
                disabled={creating}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-stone-900 text-white rounded-full font-medium hover:bg-stone-800 transition-colors shadow-sm disabled:opacity-70"
              >
                <Plus className="w-5 h-5" />
                <span>New Entry</span>
              </button>

              <button
                onClick={() => navigate("/magic-capture")}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-white dark:bg-[#262626] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-full font-medium hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors shadow-sm"
              >
                <Mic className="w-5 h-5" />
                <span>Magic Capture</span>
              </button>
            </div>
          </div>
        )}

        {/* Mobile Search */}
        <div className="relative w-full mb-8 sm:hidden">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400 dark:text-stone-500 " />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-3 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-xl text-sm text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 transition-shadow outline-none shadow-sm"
          />
        </div>

        {filteredEntries.length === 0 ? (
          <div className="text-center py-20 flex flex-col items-center max-w-md mx-auto">
            <div className="w-16 h-16 bg-white dark:bg-[#262626] border border-stone-100 dark:border-stone-800 rounded-full flex items-center justify-center mb-6 text-stone-300 shadow-sm">
              <FileText className="w-6 h-6" />
            </div>
            <h3 className="text-xl font-serif text-stone-900 dark:text-stone-100 mb-2">
              No notes found
            </h3>
            <p className="text-stone-500 dark:text-stone-400 text-base leading-relaxed">
              {searchQuery
                ? "Try a different search term or check your archive."
                : "Create a new entry or try Magic Capture to get started."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 max-w-7xl">
            {filteredEntries.map((entry) => {
              const date = entry.updatedAt
                ? new Date(entry.updatedAt.toMillis()).toLocaleDateString(
                    undefined,
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    },
                  )
                : "Just now";

              // Get preview text and strip HTML
              const rawPreview = entry.content
                ? entry.content
                : entry.messages?.[0]?.parts[0]?.text || "Empty note";

              const previewText = stripHtml(rawPreview);

              return (
                <button
                  key={entry.id}
                  onClick={() => navigate(`/entry/${entry.id}`)}
                  className="bg-white dark:bg-[#262626] p-6 rounded-2xl border border-stone-200 dark:border-stone-800 hover:border-stone-300 hover:shadow-md text-left transition-all duration-200 group flex flex-col h-56 relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-stone-100 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="flex justify-between items-start mb-3">
                    <h3 className="font-serif text-lg text-stone-900 dark:text-stone-100 group-hover:text-stone-700 dark:group-hover:text-stone-300 transition-colors line-clamp-1 flex-1 pr-2">
                      {entry.title || "Untitled Entry"}
                    </h3>
                    {entry.priority && (
                      <Star className="w-4 h-4 text-[#D4AF37] fill-[#D4AF37] flex-shrink-0 mt-1" />
                    )}
                  </div>
                  <p className="text-sm text-stone-600 dark:text-stone-300 leading-relaxed mt-1 line-clamp-4 flex-1">
                    {previewText}
                  </p>
                  
                  <div className="flex items-center gap-2 text-xs text-stone-400 dark:text-stone-500 mt-4 pt-4 border-t border-stone-100 dark:border-stone-800 font-medium tracking-wide uppercase">
                    <span className="flex-1">{date}</span>
                    {filterType === "bin" ? (
                      <div className="flex items-center gap-2">
                        <div
                          onClick={(e) => handleRestore(e, entry)}
                          className="p-1.5 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors text-stone-500 hover:text-stone-900 dark:hover:text-stone-100"
                          title="Restore"
                        >
                          <RefreshCw className="w-4 h-4" />
                        </div>
                        <div
                          onClick={(e) => {
                            e.stopPropagation();
                            setEntryToDelete(entry);
                            setDeleteInput("");
                          }}
                          className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors text-stone-500 hover:text-red-600 dark:hover:text-red-400"
                          title="Delete Forever"
                        >
                          <Trash className="w-4 h-4" />
                        </div>
                      </div>
                    ) : (
                      entry.messages?.length > 0 && (
                        <>
                          <span className="w-1 h-1 bg-stone-300 rounded-full mx-1" />
                          <span>AI Notes</span>
                        </>
                      )
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </main>
      <ConfirmDialog
        isOpen={!!entryToDelete}
        title="Delete Forever"
        message="This will permanently delete this journal entry and its attachments. This action cannot be undone."
        confirmText="Delete Forever"
        cancelText="Cancel"
        onConfirm={handleDeleteForever}
        onCancel={() => {
          setEntryToDelete(null);
          setDeleteInput("");
        }}
        isDestructive={true}
        disabled={deleteInput !== "DELETE" || deleting}
      >
        <div className="mt-4 mb-2">
          <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-2">
            Type DELETE to confirm
          </label>
          <input
            type="text"
            value={deleteInput}
            onChange={(e) => setDeleteInput(e.target.value)}
            placeholder="DELETE"
            className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg px-3 py-2 text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:outline-none focus:ring-2 focus:ring-red-500/50"
          />
        </div>
      </ConfirmDialog>
    </AppLayout>
  );
}
