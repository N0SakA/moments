let serviceWorkerRegistration: ServiceWorkerRegistration | null = null;
const activeTimers = new Map<string, number>();

export async function initNotifications() {
 if (!('Notification' in window)) {
 return false;
 }
 
 if ('serviceWorker' in navigator) {
 try {
 serviceWorkerRegistration = await navigator.serviceWorker.register('/service-worker.js');
 } catch (err) {
 console.warn('Service worker registration failed:', err);
 }
 }

 return true;
}

export async function requestNotificationPermission(): Promise<NotificationPermission> {
 if (!('Notification' in window)) return 'denied';
 return await Notification.requestPermission();
}

export function getNotificationPermission(): NotificationPermission {
 if (!('Notification' in window)) return 'denied';
 return Notification.permission;
}

export function scheduleEventReminder(event: { id: string, title: string, date: string, startTime?: string, reminderConfig?: string }) {
 // Clear any existing timer for this event to avoid duplicates
 clearEventReminder(event.id);

 if (getNotificationPermission() !== 'granted') return;
 if (!event.reminderConfig || event.reminderConfig === 'No reminder') return;
 
 const reminderTime = calculateReminderTime(event);
 if (!reminderTime) return;

 const now = Date.now();
 const delay = reminderTime.getTime() - now;

 // Don't schedule if the reminder time is in the past
 if (delay <= 0) return;

 // Set timeout for browser-local notification
 const timerId = window.setTimeout(() => {
 triggerNotification(event);
 }, delay);

 activeTimers.set(event.id, timerId);
}

export function clearEventReminder(eventId: string) {
 const timerId = activeTimers.get(eventId);
 if (timerId) {
 window.clearTimeout(timerId);
 activeTimers.delete(eventId);
 }
}

export function clearAllReminders() {
 activeTimers.forEach(timerId => window.clearTimeout(timerId));
 activeTimers.clear();
}

export function syncReminders(events: any[]) {
 clearAllReminders();
 events.forEach(scheduleEventReminder);
}

function calculateReminderTime(event: { date: string, startTime?: string, reminderConfig?: string }): Date | null {
 if (!event.date) return null;
 
 const timeStr = event.startTime || '00:00';
 const eventDate = new Date(`${event.date}T${timeStr}:00`);

 if (isNaN(eventDate.getTime())) return null;

 switch (event.reminderConfig) {
 case 'At time of event':
 return eventDate;
 case '10 minutes before':
 return new Date(eventDate.getTime() - 10 * 60000);
 case '30 minutes before':
 return new Date(eventDate.getTime() - 30 * 60000);
 case '1 hour before':
 return new Date(eventDate.getTime() - 60 * 60000);
 case '1 day before':
 return new Date(eventDate.getTime() - 24 * 60 * 60000);
 default:
 return null;
 }
}

async function triggerNotification(event: { id: string, title: string, date: string, startTime?: string }) {
 const title = `Reminder: ${event.title}`;
 const options = {
 body: event.startTime ? `Starts at ${event.startTime}` : `Scheduled for ${event.date}`,
 icon: '/favicon.ico',
 tag: `event-${event.id}` // Prevent duplicate notifications for the same event
 };

 try {
 if (serviceWorkerRegistration && 'showNotification' in serviceWorkerRegistration) {
 await serviceWorkerRegistration.showNotification(title, options);
 } else if ('Notification' in window && Notification.permission === 'granted') {
 new Notification(title, options);
 }
 } catch (error) {
 console.error('Failed to show notification', error);
 }
}
