export class VoiceService {
 private mediaRecorder: MediaRecorder | null = null;
 private audioChunks: Blob[] = [];
 private stream: MediaStream | null = null;
 
 async startRecording(): Promise<void> {
 if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
 throw new Error('Audio recording is not supported in this browser.');
 }

 this.audioChunks = [];
 
 try {
 this.stream = await navigator.mediaDevices.getUserMedia({ 
 audio: {
 echoCancellation: true,
 noiseSuppression: true,
 autoGainControl: true
 } 
 });
 
 const mimeType = this.getSupportedMimeType();
 this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });

 this.mediaRecorder.ondataavailable = (event) => {
 if (event.data && event.data.size > 0) {
 this.audioChunks.push(event.data);
 }
 };

 this.mediaRecorder.start(200); // collect chunks every 200ms
 } catch (error: any) {
 console.error('Microphone permission denied or error:', error);
 throw new Error('Could not access microphone. Please ensure permissions are granted.');
 }
 }

 stopRecording(): Promise<{ blob: Blob, mimeType: string }> {
 return new Promise((resolve, reject) => {
 if (!this.mediaRecorder) {
 return reject(new Error('No active recording.'));
 }

 this.mediaRecorder.onstop = () => {
 const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
 const audioBlob = new Blob(this.audioChunks, { type: mimeType });
 
 // Cleanup after we have constructed the Blob securely
 if (this.stream) {
 this.stream.getTracks().forEach(track => track.stop());
 }
 this.mediaRecorder = null;
 this.stream = null;

 resolve({ blob: audioBlob, mimeType });
 };

 try {
 if (this.mediaRecorder.state !== 'inactive') {
 this.mediaRecorder.requestData(); // Force flushing remaining data
 this.mediaRecorder.stop();
 } else {
 resolve({ blob: new Blob(this.audioChunks, { type: this.mediaRecorder.mimeType }), mimeType: this.mediaRecorder.mimeType });
 }
 } catch (err) {
 reject(err);
 }
 });
 }

 cancelRecording(): void {
 if (this.mediaRecorder) {
 // Remove onstop handler so we don't resolve the promise if it was pending
 this.mediaRecorder.onstop = null;
 if (this.mediaRecorder.state !== 'inactive') {
 this.mediaRecorder.stop();
 }
 if (this.stream) {
 this.stream.getTracks().forEach(track => track.stop());
 }
 this.mediaRecorder = null;
 this.stream = null;
 this.audioChunks = [];
 }
 }

 private getSupportedMimeType(): string {
 const types = [
 'audio/webm;codecs=opus',
 'audio/webm',
 'audio/ogg;codecs=opus',
 'audio/mp4'
 ];
 // Check global context for MediaRecorder just to be safe
 if (typeof MediaRecorder !== 'undefined') {
 for (const type of types) {
 if (MediaRecorder.isTypeSupported(type)) {
 return type;
 }
 }
 }
 return 'audio/webm'; // fallback
 }
}

export const voiceService = new VoiceService();
