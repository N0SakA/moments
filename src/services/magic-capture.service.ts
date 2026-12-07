export interface MagicCaptureResult {
 title: string;
 journalText: string;
 emotionalTag: string;
 followUpQuestion: string;
 transcriptText?: string;
}

export async function processMagicCapture(audioBlob: Blob, mimeType: string, idToken: string): Promise<MagicCaptureResult> {
 const base64Audio = await blobToBase64(audioBlob);

 const response = await fetch('/api/gemini/magic-capture', {
 method: 'POST',
 headers: {
 'Content-Type': 'application/json',
 'Authorization': `Bearer ${idToken}`
 },
 body: JSON.stringify({
 audioData: base64Audio,
 mimeType: mimeType
 })
 });

 if (!response.ok) {
 const errorData = await response.json().catch(() => ({}));
 throw new Error(errorData.error || 'Failed to process audio on the server.');
 }

 const data = await response.json();
 
 if (data.title === 'Error' || data.journalText?.includes('Transcription failed')) {
 throw new Error(data.journalText || "I couldn't reliably understand that recording. Please try again.");
 }
 
 return data as MagicCaptureResult;
}

function blobToBase64(blob: Blob): Promise<string> {
 return new Promise((resolve, reject) => {
 const reader = new FileReader();
 reader.onloadend = () => {
 const dataUrl = reader.result as string;
 // Extract the raw base64 part
 const base64 = dataUrl.split(',')[1];
 resolve(base64);
 };
 reader.onerror = reject;
 reader.readAsDataURL(blob);
 });
}
