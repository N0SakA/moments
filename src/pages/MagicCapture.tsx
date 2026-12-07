import { useState, useEffect, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";
import AppLayout from "../components/layout/AppLayout";
import { voiceService } from "../services/voice.service";
import {
  processMagicCapture,
  MagicCaptureResult,
} from "../services/magic-capture.service";
import {
  Mic,
  Square,
  Loader2,
  RefreshCw,
  Save,
  Trash2,
  MicOff,
  AlertCircle,
} from "lucide-react";
import { useNavigate } from "react-router";
import { collection, addDoc, serverTimestamp } from "firebase/firestore";
import { db } from "../lib/firebase";

const MAX_RECORDING_SECONDS = 300; // 5 minutes

export default function MagicCapture() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<MagicCaptureResult | null>(null);

  const [editedTitle, setEditedTitle] = useState("");
  const [editedText, setEditedText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
      voiceService.cancelRecording();
    };
  }, []);

  useEffect(() => {
    if (isRecording) {
      timerRef.current = window.setInterval(() => {
        setRecordingTime((prev) => {
          if (prev >= MAX_RECORDING_SECONDS) {
            handleStopRecording();
            return prev;
          }
          return prev + 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) window.clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isRecording]);

  const handleStartRecording = async () => {
    setError(null);
    setResult(null);
    setRecordingTime(0);
    try {
      await voiceService.startRecording();
      setIsRecording(true);
    } catch (err: any) {
      setError(err.message || "Failed to start recording.");
    }
  };

  const handleStopRecording = async () => {
    if (!isRecording) return;
    setIsRecording(false);

    if (recordingTime < 1) {
      voiceService.cancelRecording();
      setError("Recording too short.");
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      if (!user) throw new Error("Not authenticated");
      const idToken = await user.getIdToken();
      const { blob, mimeType } = await voiceService.stopRecording();

      const captureResult = await processMagicCapture(blob, mimeType, idToken);

      setResult(captureResult);
      setEditedTitle(captureResult.title);
      setEditedText(captureResult.journalText);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to process audio.");
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelRecording = () => {
    if (isRecording) {
      voiceService.cancelRecording();
      setIsRecording(false);
      setRecordingTime(0);
    }
  };

  const handleDiscard = () => {
    setResult(null);
    setEditedTitle("");
    setEditedText("");
    setRecordingTime(0);
    setError(null);
  };

  const handleSave = async () => {
    if (!user || !result) return;
    setProcessing(true);
    try {
      const entriesRef = collection(db, "users", user.uid, "entries");
      const newEntry = await addDoc(entriesRef, {
        userId: user.uid,
        title: editedTitle || "Magic Capture",
        content: editedText,
        status: "active",
        priority: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        messages: [],
        captureMethod: "voice",
        emotionalTag: result.emotionalTag,
      });

      navigate(`/entry/${newEntry.id}`);
    } catch (err: any) {
      console.error("Failed to save entry", err);
      setError("Failed to save journal entry.");
      setProcessing(false);
    }
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  return (
    <AppLayout onCreateEntry={() => navigate("/dashboard")}>
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-[#F9F9F8]">
        <div className="max-w-2xl w-full bg-white dark:bg-[#262626] rounded-3xl shadow-sm border border-stone-100 dark:border-stone-800 p-8 sm:p-12 min-h-[500px] flex flex-col relative">
          <h2 className="font-serif text-3xl text-stone-900 dark:text-stone-100 mb-2 text-center">
            Magic Capture
          </h2>
          <p className="text-stone-500 dark:text-stone-400 text-center mb-8 text-sm">
            Just talk. I'll turn it into a journal entry.
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 rounded-xl flex items-start gap-3 text-sm">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {!isRecording && !processing && !result && (
            <div className="flex-1 flex flex-col items-center justify-center">
              <button
                onClick={handleStartRecording}
                className="w-24 h-24 rounded-full bg-stone-900 text-white flex items-center justify-center hover:scale-105 hover:bg-stone-800 transition-all shadow-lg"
              >
                <Mic className="w-10 h-10" />
              </button>
              <p className="mt-6 text-stone-500 dark:text-stone-400 text-sm font-medium">
                Tap to speak
              </p>
              <p className="mt-2 text-stone-400 dark:text-stone-500 text-xs text-center max-w-xs">
                Speak freely. You can edit everything before saving. Your
                recording is processed to create your journal draft and is not
                permanently saved.
              </p>
            </div>
          )}

          {isRecording && !processing && (
            <div className="flex-1 flex flex-col items-center justify-center">
              <div className="relative flex items-center justify-center">
                <div className="absolute inset-0 bg-red-500 rounded-full animate-ping opacity-20 scale-150"></div>
                <div className="w-24 h-24 rounded-full bg-red-50 text-red-500 flex items-center justify-center z-10 border border-red-100">
                  <Mic className="w-10 h-10 animate-pulse" />
                </div>
              </div>
              <div className="mt-8 font-mono text-3xl text-stone-900 dark:text-stone-100 font-medium tracking-wider">
                {formatTime(recordingTime)}
              </div>

              <div className="mt-12 flex items-center gap-6">
                <button
                  onClick={handleCancelRecording}
                  className="px-6 py-3 rounded-full text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 font-medium transition-colors text-sm"
                >
                  Cancel
                </button>
                <button
                  onClick={handleStopRecording}
                  className="px-8 py-3 rounded-full bg-stone-900 text-white hover:bg-stone-800 font-medium transition-colors flex items-center gap-2 shadow-md"
                >
                  <Square className="w-4 h-4 fill-current" />
                  Stop & Process
                </button>
              </div>
            </div>
          )}

          {processing && (
            <div className="flex-1 flex flex-col items-center justify-center space-y-6">
              <Loader2 className="w-12 h-12 text-stone-300 animate-spin" />
              <div className="text-center">
                <p className="text-stone-900 dark:text-stone-100 font-medium text-lg">
                  Processing your capture...
                </p>
                <p className="text-stone-500 dark:text-stone-400 text-sm mt-1">
                  Transforming thoughts into journal format
                </p>
              </div>
            </div>
          )}

          {result && !processing && (
            <div className="flex-1 flex flex-col animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex px-3 py-1 bg-stone-100 dark:bg-stone-800 text-stone-700 dark:text-stone-300 text-xs font-semibold rounded-full uppercase tracking-wider">
                  {result.emotionalTag}
                </span>
                <span className="text-xs text-stone-400 dark:text-stone-500 flex items-center gap-1">
                  <Mic className="w-3 h-3" /> Magic Capture
                </span>
              </div>

              {result.transcriptText && (
                <div className="mb-6 p-5 bg-stone-50 dark:bg-stone-900 rounded-xl border border-stone-200 dark:border-stone-800 ">
                  <p className="text-xs font-bold text-stone-500 dark:text-stone-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Mic className="w-3 h-3" /> Your Transcript
                  </p>
                  <p className="text-sm text-stone-700 dark:text-stone-300 whitespace-pre-wrap italic leading-relaxed">
                    "{result.transcriptText}"
                  </p>
                </div>
              )}

              <p className="text-xs font-bold text-stone-800 dark:text-stone-200 uppercase tracking-wider mb-2">
                GENERATED JOURNAL
              </p>

              <input
                value={editedTitle}
                onChange={(e) => setEditedTitle(e.target.value)}
                className="text-2xl font-serif font-medium text-stone-900 dark:text-stone-100 border-none focus:ring-0 p-0 mb-4 bg-transparent placeholder-stone-300 dark:placeholder-stone-500"
                placeholder="Entry Title"
              />

              <textarea
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="flex-1 w-full min-h-[200px] border-none focus:ring-0 p-0 bg-transparent text-stone-700 dark:text-stone-300 leading-relaxed resize-none placeholder-stone-300 dark:placeholder-stone-500"
                placeholder="Your journal entry..."
              />

              <div className="mt-6 p-4 bg-blue-50/50 rounded-xl border border-blue-100/50">
                <p className="text-xs font-semibold text-blue-800 uppercase tracking-wider mb-1.5">
                  Reflection Question
                </p>
                <p className="text-sm text-blue-900">
                  {result.followUpQuestion}
                </p>
              </div>

              <div className="mt-8 flex items-center justify-between pt-6 border-t border-stone-100 dark:border-stone-800 ">
                <button
                  onClick={handleDiscard}
                  className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-500 dark:text-stone-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  Discard
                </button>

                <div className="flex items-center gap-3">
                  <button
                    onClick={handleStartRecording}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 rounded-lg transition-colors"
                  >
                    <RefreshCw className="w-4 h-4" />
                    Retake
                  </button>
                  <button
                    onClick={handleSave}
                    className="flex items-center gap-2 px-6 py-2 text-sm font-medium text-white bg-stone-900 hover:bg-stone-800 rounded-lg transition-colors shadow-sm"
                  >
                    <Save className="w-4 h-4" />
                    Save to Journal
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
