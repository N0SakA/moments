import { auth } from "../lib/firebase";
export async function streamGeminiChat(
 prompt: string,
 history: any[],
 onChunk: (text: string) => void,
 onComplete: () => void,
 onError: (error: Error) => void
) {
 try {
 const user = auth.currentUser;
 if (!user) throw new Error("You must be signed in to use AI chat.");
 const idToken = await user.getIdToken();
 const response = await fetch('/api/gemini/chat', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${idToken}`,
 },
 body: JSON.stringify({
 prompt,
 history,
 stream: true
 })
 });

 if (!response.ok) {
 throw new Error(`HTTP error! status: ${response.status}`);
 }
 
 if (!response.body) {
 throw new Error('No readable stream available');
 }

 const reader = response.body.getReader();
 const decoder = new TextDecoder('utf-8');
 let done = false;
 let buffer = '';

 while (!done) {
 const { value, done: readerDone } = await reader.read();
 done = readerDone;
 if (value) {
 buffer += decoder.decode(value, { stream: true });
 
 // SSE messages are separated by \n\n
 const messages = buffer.split('\n\n');
 // Keep the last partial message in the buffer
 buffer = messages.pop() || '';
 
 for (const message of messages) {
 if (message.startsWith('data: ')) {
 const dataStr = message.slice(6);
 if (dataStr === '[DONE]') {
 onComplete();
 return;
 }
 try {
 const data = JSON.parse(dataStr);
 if (data.error) {
 onError(new Error(data.error));
 return;
 }
 if (data.text) {
 onChunk(data.text);
 }
 } catch (e) {
 console.error('Error parsing SSE data:', e, dataStr);
 }
 }
 }
 }
 }
 
 onComplete();
 } catch (error: any) {
 onError(error);
 }
}
