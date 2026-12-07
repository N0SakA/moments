import { useState, useMemo } from "react";
import { PlannerEvent, EventType } from "../../types";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface CalendarViewProps {
  events: PlannerEvent[];
  onDateClick: (date: string) => void;
  onEventClick: (event: PlannerEvent) => void;
}

export default function CalendarView({
  events,
  onDateClick,
  onEventClick,
}: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());

  const getDaysInMonth = (year: number, month: number) =>
    new Date(year, month + 1, 0).getDate();
  const getFirstDayOfMonth = (year: number, month: number) =>
    new Date(year, month, 1).getDay();

  const prevMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1),
    );
  const nextMonth = () =>
    setCurrentDate(
      new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1),
    );

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const days = [];
  // Empty cells before start of month
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }
  // Days of the month
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const eventTypeColors: Record<EventType, string> = {
    Meeting: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
    Birthday: "bg-fuchsia-100 text-fuchsia-700",
    Personal: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
    "Important Date": "bg-rose-100 text-rose-700",
    Reminder: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
    Other: "bg-stone-200 dark:bg-stone-800 text-stone-700 dark:text-stone-300",
  };

  const getEventsForDate = (dateStr: string) =>
    events.filter((e) => e.date === dateStr);

  return (
    <div className="bg-white dark:bg-[#262626] rounded-xl border border-stone-200 dark:border-stone-800 shadow-sm overflow-hidden flex flex-col h-full">
      <div className="flex items-center justify-between p-4 border-b border-stone-100 dark:border-stone-800 ">
        <h3 className="font-serif text-lg font-medium text-stone-900 dark:text-stone-100 ">
          {currentDate.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </h3>
        <div className="flex items-center gap-2">
          <button
            onClick={prevMonth}
            className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextMonth}
            className="p-1.5 rounded hover:bg-stone-100 dark:hover:bg-stone-800 text-stone-600 dark:text-stone-300 transition-colors"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 border-b border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 ">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
          <div
            key={day}
            className="py-2 text-center text-xs font-semibold text-stone-500 dark:text-stone-400 uppercase tracking-wider"
          >
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 flex-1">
        {days.map((day, idx) => {
          if (!day) {
            return (
              <div
                key={`empty-${idx}`}
                className="border-b border-r border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-900 min-h-[100px]"
              />
            );
          }

          const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const dayEvents = getEventsForDate(dateStr);
          const isToday = dateStr === new Date().toISOString().split("T")[0];

          return (
            <div
              key={`day-${day}`}
              className={`border-b border-r border-stone-100 dark:border-stone-800 min-h-[100px] p-2 hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors flex flex-col gap-1 ${idx % 7 === 6 ? "border-r-0" : ""}`}
            >
              <div className="flex justify-between items-start">
                <span
                  className={`text-sm font-medium w-7 h-7 flex items-center justify-center rounded-full ${isToday ? "bg-stone-900 text-white" : "text-stone-700 dark:text-stone-300"}`}
                >
                  {day}
                </span>
                <button
                  onClick={() => onDateClick(dateStr)}
                  className="text-stone-400 dark:text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 opacity-0 group-hover:opacity-100 text-xs px-1"
                >
                  +
                </button>
              </div>
              <div className="flex-1 overflow-y-auto mt-1 space-y-1 no-scrollbar">
                {dayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    onClick={() => onEventClick(ev)}
                    className={`text-left w-full truncate text-[10px] px-1.5 py-0.5 rounded ${eventTypeColors[ev.eventType] || "bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300"}`}
                  >
                    {ev.startTime && `${ev.startTime} `}
                    {ev.title}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
