import { useEffect, useState, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import AppLayout from "../components/layout/AppLayout";
import { PlannerEvent } from "../types";
import {
  getUserEvents,
  createEvent,
  updateEvent,
  deleteEvent,
} from "../services/planner.service";
import {
  initNotifications,
  requestNotificationPermission,
  getNotificationPermission,
  syncReminders,
} from "../services/notification.service";
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Trash2,
  Edit2,
  Loader2,
  CalendarDays,
  ExternalLink,
  Bell,
  BellOff,
  BellRing,
} from "lucide-react";
import { useNavigate } from "react-router";
import EventModal from "../components/planner/EventModal";
import CalendarView from "../components/planner/CalendarView";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";

type TabView = "Today" | "Upcoming" | "Calendar";

export default function Planner() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [events, setEvents] = useState<PlannerEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingEntry, setCreatingEntry] = useState(false);
  const [notificationStatus, setNotificationStatus] = useState<
    NotificationPermission | "unsupported"
  >("default");
  const [eventToDelete, setEventToDelete] = useState<string | null>(null);

  const [currentTab, setCurrentTab] = useState<TabView>("Today");
  const [showModal, setShowModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<PlannerEvent | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>("");

  useEffect(() => {
    initNotifications().then((supported) => {
      if (supported) {
        setNotificationStatus(getNotificationPermission());
      } else {
        setNotificationStatus("unsupported");
      }
    });
  }, []);

  useEffect(() => {
    if (notificationStatus === "granted") {
      syncReminders(events);
    }
  }, [events, notificationStatus]);

  const handleRequestNotifications = async () => {
    if (notificationStatus === "unsupported") return;
    const perm = await requestNotificationPermission();
    setNotificationStatus(perm);
  };

  const handleCreateEntry = async () => {
    if (!user || creatingEntry) return;
    setCreatingEntry(true);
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
      setCreatingEntry(false);
    }
  };

  const fetchEvents = async () => {
    if (!user) return;
    try {
      const data = await getUserEvents(user.uid);
      setEvents(data);
    } catch (err) {
      console.error("Error fetching events:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, [user]);

  const openNewEventModal = (dateStr?: string) => {
    setEditingEvent(null);
    setSelectedDate(dateStr || new Date().toISOString().split("T")[0]);
    setShowModal(true);
  };

  const openEditModal = (event: PlannerEvent) => {
    setEditingEvent(event);
    setShowModal(true);
  };

  const handleSaveEvent = async (eventData: Partial<PlannerEvent>) => {
    if (!user) return;
    if (editingEvent) {
      await updateEvent(user.uid, editingEvent.id, eventData);
    } else {
      await createEvent(
        user.uid,
        eventData as Omit<
          PlannerEvent,
          "id" | "userId" | "createdAt" | "updatedAt"
        >,
      );
    }
    await fetchEvents();
  };

  const handleDelete = (eventId: string) => {
    setEventToDelete(eventId);
  };

  const confirmDelete = async () => {
    if (!user || !eventToDelete) return;
    try {
      await deleteEvent(user.uid, eventToDelete);
      await fetchEvents();
    } catch (err) {
      console.error("Failed to delete", err);
    } finally {
      setEventToDelete(null);
    }
  };

  // Group events by date
  const todayStr = new Date().toISOString().split("T")[0];

  const todayEvents = useMemo(() => {
    return events.filter((e) => e.date === todayStr);
  }, [events, todayStr]);

  const upcomingEvents = useMemo(() => {
    const upcoming = events.filter((e) => e.date > todayStr);
    const groups: Record<string, PlannerEvent[]> = {};
    upcoming.forEach((ev) => {
      if (!groups[ev.date]) groups[ev.date] = [];
      groups[ev.date].push(ev);
    });
    return Object.keys(groups)
      .sort()
      .map((dateKey) => ({
        date: dateKey,
        dateObj: new Date(dateKey + "T00:00:00"),
        events: groups[dateKey],
      }));
  }, [events, todayStr]);

  const eventTypeColors: Record<string, string> = {
    Meeting: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    Birthday: "bg-fuchsia-100 text-fuchsia-700",
    Personal: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    "Important Date": "bg-rose-100 text-rose-700",
    Reminder: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    Other: "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300",
  };

  const EventList = ({
    evs,
    hideDate,
  }: {
    evs: PlannerEvent[];
    hideDate?: boolean;
  }) => (
    <div className="space-y-3">
      {evs.map((ev) => (
        <div
          key={ev.id}
          className="bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 rounded-xl p-4 shadow-sm hover:shadow-md transition-shadow group flex flex-col sm:flex-row justify-between items-start gap-4"
        >
          <div className="flex-1 min-w-0 w-full">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span
                className={`text-[10px] sm:text-xs font-semibold px-2 py-0.5 rounded-full ${eventTypeColors[ev.eventType] || "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300"}`}
              >
                {ev.eventType}
              </span>
              <h4 className="font-medium text-stone-900 dark:text-stone-100 truncate text-base">
                {ev.title}
              </h4>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500 dark:text-stone-400 mt-2">
              {!hideDate && (
                <div className="flex items-center gap-1">
                  <CalendarIcon className="w-3.5 h-3.5" />
                  {new Date(ev.date + "T00:00:00").toLocaleDateString(
                    undefined,
                    { weekday: "short", month: "short", day: "numeric" },
                  )}
                </div>
              )}
              {(ev.startTime || ev.endTime) && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {ev.startTime || "Any time"} {ev.endTime && `- ${ev.endTime}`}
                </div>
              )}
              {ev.reminderConfig && ev.reminderConfig !== "No reminder" && (
                <div className="flex items-center gap-1">
                  🔔 {ev.reminderConfig}
                </div>
              )}
            </div>

            {ev.description && (
              <p className="mt-2 text-sm text-stone-600 dark:text-stone-300 line-clamp-2">
                {ev.description}
              </p>
            )}

            {ev.linkedEntryId && (
              <div className="mt-3">
                <button
                  onClick={() => navigate(`/entry/${ev.linkedEntryId}`)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 rounded-md transition-colors"
                >
                  <FileTextIcon className="w-3.5 h-3.5" />
                  View Linked Entry
                  <ExternalLink className="w-3 h-3 ml-0.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => openEditModal(ev)}
              className="p-2 sm:p-1.5 text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-lg transition-colors"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDelete(ev.id)}
              className="p-2 sm:p-1.5 text-stone-400 dark:text-stone-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <AppLayout onCreateEntry={handleCreateEntry}>
      <header className="bg-[#FAF9F7] dark:bg-[#1A1A1A] sticky top-0 z-10 px-6 py-4 border-b border-stone-200 dark:border-stone-800 md:pl-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xl font-serif text-stone-900 dark:text-stone-100 ">
              <CalendarDays className="w-5 h-5 text-stone-400 dark:text-stone-500 " />
              <h2>Planner</h2>
            </div>

            {/* Notification Status */}
            <div className="flex items-center">
              {notificationStatus === "unsupported" ? (
                <span className="text-xs text-stone-400 dark:text-stone-500 flex items-center gap-1">
                  <BellOff className="w-3.5 h-3.5" /> Unsupported
                </span>
              ) : notificationStatus === "granted" ? (
                <span className="text-xs text-green-600 font-medium flex items-center gap-1 bg-green-50 px-2 py-1 rounded-md">
                  <BellRing className="w-3.5 h-3.5" /> Reminders ON
                </span>
              ) : notificationStatus === "denied" ? (
                <span
                  className="text-xs text-red-500 dark:text-red-400 font-medium flex items-center gap-1 bg-red-50 dark:bg-red-900/30 px-2 py-1 rounded-md"
                  title="Enable in browser settings"
                >
                  <BellOff className="w-3.5 h-3.5" /> Blocked
                </span>
              ) : (
                <button
                  onClick={handleRequestNotifications}
                  className="text-xs text-stone-600 dark:text-stone-300 font-medium flex items-center gap-1 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 px-2 py-1 rounded-md transition-colors"
                >
                  <Bell className="w-3.5 h-3.5" /> Enable Reminders
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex bg-white dark:bg-[#262626] p-1 rounded-xl shadow-sm border border-stone-200 dark:border-stone-800 ">
              {(["Today", "Upcoming", "Calendar"] as TabView[]).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setCurrentTab(tab)}
                  className={`px-4 py-1.5 text-sm font-medium rounded-lg transition-all ${currentTab === tab ? "bg-stone-100 dark:bg-stone-800 text-stone-900 dark:text-stone-100 " : "text-stone-500 dark:text-stone-400 hover:text-stone-700 dark:hover:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 "}`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <button
              onClick={() => openNewEventModal()}
              className="flex items-center gap-2 bg-stone-900 text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-800 transition-colors shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Event</span>
            </button>
          </div>
        </div>
      </header>

      <main
        className={`flex-1 bg-[#FAF9F7] dark:bg-[#1A1A1A] overflow-auto p-4 sm:p-6 mx-auto w-full min-h-[calc(100vh-73px)]`}
      >
        <div
          className={
            currentTab === "Calendar"
              ? "max-w-6xl mx-auto h-full"
              : "max-w-4xl mx-auto"
          }
        >
          {loading ? (
            <div className="flex justify-center items-center h-40">
              <Loader2 className="w-8 h-8 animate-spin text-stone-400 dark:text-stone-500 " />
            </div>
          ) : (
            <>
              {currentTab === "Today" && (
                <div className="space-y-6">
                  <h3 className="font-serif text-lg text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-blue-500" />
                    Today,{" "}
                    {new Date().toLocaleDateString(undefined, {
                      month: "long",
                      day: "numeric",
                    })}
                  </h3>
                  {todayEvents.length === 0 ? (
                    <p className="text-stone-500 dark:text-stone-400 ">
                      No events scheduled for today.
                    </p>
                  ) : (
                    <EventList evs={todayEvents} hideDate />
                  )}
                </div>
              )}

              {currentTab === "Upcoming" && (
                <div className="space-y-10 mt-6">
                  {upcomingEvents.length === 0 ? (
                    <p className="text-stone-500 dark:text-stone-400 ">
                      No upcoming events.
                    </p>
                  ) : (
                    upcomingEvents.map((group) => (
                      <div key={group.date} className="relative pl-4 sm:pl-0">
                        <div className="sticky top-0 sm:-top-2 z-10 bg-[#FAF9F7] dark:bg-[#1A1A1A] backdrop-blur-sm py-2 mb-4 -mx-2 px-2 border-b border-stone-200 dark:border-stone-800 flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100 ">
                          <div className="w-8 sm:w-12 text-center text-stone-400 dark:text-stone-500 shrink-0">
                            <div className="text-xs uppercase">
                              {group.dateObj.toLocaleDateString(undefined, {
                                weekday: "short",
                              })}
                            </div>
                            <div className="text-lg font-serif">
                              {group.dateObj.getDate()}
                            </div>
                          </div>
                          <div className="flex-1">
                            {group.dateObj.toLocaleDateString(undefined, {
                              month: "long",
                              year: "numeric",
                            })}
                          </div>
                        </div>
                        <div className="sm:ml-12 pl-2 sm:pl-4 border-l-2 border-stone-200 dark:border-stone-800 ">
                          <EventList evs={group.events} hideDate />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {currentTab === "Calendar" && (
                <div className="h-full min-h-[600px]">
                  <CalendarView
                    events={events}
                    onDateClick={(dateStr) => openNewEventModal(dateStr)}
                    onEventClick={openEditModal}
                  />
                </div>
              )}
            </>
          )}
        </div>
      </main>

      <EventModal
        userId={user?.uid || ""}
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSave={handleSaveEvent}
        initialData={editingEvent}
        selectedDate={selectedDate}
      />

      <ConfirmDialog
        isOpen={eventToDelete !== null}
        title="Delete Event"
        message="Are you sure you want to delete this event? This action cannot be undone."
        confirmText="Delete Event"
        isDestructive={true}
        onConfirm={confirmDelete}
        onCancel={() => setEventToDelete(null)}
      />
    </AppLayout>
  );
}

function FileTextIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
      <path d="M14 2v4a2 2 0 0 0 2 2h4" />
      <path d="M10 9H8" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  );
}
