import { useState, useEffect } from "react";
import { PlannerEvent, EventType, ReminderConfig, Entry } from "../../types";
import { collection, query, orderBy, getDocs } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { Loader2 } from "lucide-react";

interface EventModalProps {
  userId: string;
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<PlannerEvent>) => Promise<void>;
  initialData?: PlannerEvent | null;
  selectedDate?: string;
}

export default function EventModal({
  userId,
  isOpen,
  onClose,
  onSave,
  initialData,
  selectedDate,
}: EventModalProps) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(
    selectedDate || new Date().toISOString().split("T")[0],
  );
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [eventType, setEventType] = useState<EventType>("Other");
  const [reminderConfig, setReminderConfig] =
    useState<ReminderConfig>("No reminder");
  const [description, setDescription] = useState("");
  const [linkedEntryId, setLinkedEntryId] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        setTitle(initialData.title);
        setDate(initialData.date);
        setStartTime(initialData.startTime || "");
        setEndTime(initialData.endTime || "");
        setEventType(initialData.eventType);
        setReminderConfig(initialData.reminderConfig);
        setDescription(initialData.description || "");
        setLinkedEntryId(initialData.linkedEntryId || "");
      } else {
        setTitle("");
        setDate(selectedDate || new Date().toISOString().split("T")[0]);
        setStartTime("");
        setEndTime("");
        setEventType("Other");
        setReminderConfig("No reminder");
        setDescription("");
        setLinkedEntryId("");
      }

      fetchEntries();
    }
  }, [isOpen, initialData, selectedDate]);

  const fetchEntries = async () => {
    setLoadingEntries(true);
    try {
      const entriesRef = collection(db, "users", userId, "entries");
      const q = query(entriesRef, orderBy("updatedAt", "desc"));
      const snapshot = await getDocs(q);
      const docs = snapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
      })) as Entry[];

      // Filter out bin
      setEntries(docs.filter((e) => e.status !== "bin"));
    } catch (err) {
      console.error("Failed to load entries:", err);
    } finally {
      setLoadingEntries(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !date) return;
    setSubmitting(true);
    try {
      const payload: Partial<PlannerEvent> = {
        title,
        date,
        eventType,
        reminderConfig,
      };

      if (startTime) payload.startTime = startTime;
      else payload.startTime = "";

      if (endTime) payload.endTime = endTime;
      else payload.endTime = "";

      if (description) payload.description = description;
      else payload.description = "";

      if (linkedEntryId) payload.linkedEntryId = linkedEntryId;
      else payload.linkedEntryId = "";

      await onSave(payload);
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-stone-900/40 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#262626] rounded-2xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center">
          <h3 className="font-serif font-medium text-lg text-stone-900 dark:text-stone-100 ">
            {initialData ? "Edit Event" : "New Event"}
          </h3>
          <button
            onClick={onClose}
            className="text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 "
          >
            &times;
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Title *
            </label>
            <input
              required
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
              placeholder="Event title"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Date *
              </label>
              <input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Type
              </label>
              <select
                value={eventType}
                onChange={(e) => setEventType(e.target.value as EventType)}
                className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
              >
                <option value="Meeting">Meeting</option>
                <option value="Birthday">Birthday</option>
                <option value="Personal">Personal</option>
                <option value="Important Date">Important Date</option>
                <option value="Reminder">Reminder</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Reminder
            </label>
            <select
              value={reminderConfig}
              onChange={(e) =>
                setReminderConfig(e.target.value as ReminderConfig)
              }
              className="w-full border-stone-200 dark:border-stone-800 rounded-lg focus:ring-stone-900 focus:border-stone-900 sm:text-sm mb-1"
            >
              <option value="No reminder">No reminder</option>
              <option value="At time of event">At time of event</option>
              <option value="10 minutes before">10 minutes before</option>
              <option value="30 minutes before">30 minutes before</option>
              <option value="1 hour before">1 hour before</option>
              <option value="1 day before">1 day before</option>
            </select>
            <p className="text-xs text-stone-500 dark:text-stone-400 ">
              Note: Browser reminders will only trigger while the application
              tab is open.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Link Journal Entry
            </label>
            <select
              value={linkedEntryId}
              onChange={(e) => setLinkedEntryId(e.target.value)}
              disabled={loadingEntries}
              className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
            >
              <option value="">-- No linked entry --</option>
              {entries.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.title || "Untitled Entry"} (
                  {new Date(entry.createdAt.toMillis()).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 dark:text-stone-300 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-lg text-stone-900 dark:text-stone-100 placeholder:text-stone-400 dark:placeholder:text-stone-500 focus:ring-2 focus:ring-stone-200 dark:focus:ring-stone-700 focus:border-stone-300 dark:focus:border-stone-700 sm:text-sm outline-none px-3 py-2 transition-shadow"
              placeholder="Optional details..."
            />
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-stone-600 dark:text-stone-300 hover:text-stone-900 dark:hover:text-stone-100 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !title || !date}
              className="px-4 py-2 text-sm font-medium text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Save Event
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
