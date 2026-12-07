/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import Landing from './pages/Landing';
import Dashboard from './pages/Dashboard';
import JournalEntry from './pages/JournalEntry';
import Planner from './pages/Planner';
import MagicCapture from './pages/MagicCapture';
import AskMyPastSelf from './pages/AskMyPastSelf';
import MemoryLens from './pages/MemoryLens';
import LifeCards from './pages/LifeCards';

import { Loader2 } from 'lucide-react';

function PrivateRoute({ children }: { children: React.ReactNode }) {
 const { user, loading } = useAuth();
 
 if (loading) {
 return (
 <div className="min-h-screen bg-stone-50 dark:bg-stone-900 flex items-center justify-center">
 <Loader2 className="w-8 h-8 animate-spin text-stone-400 dark:text-stone-500 " />
 </div>
 );
 }
 
 return user ? <>{children}</> : <Navigate to="/" />;
}

export default function App() {
 return (
 <AuthProvider>
 <ThemeProvider>
 <Router>
 <Routes>
 <Route path="/" element={<Landing />} />
 <Route 
 path="/dashboard" 
 element={
 <PrivateRoute>
 <Dashboard />
 </PrivateRoute>
 } 
 />
 <Route 
 path="/planner" 
 element={
 <PrivateRoute>
 <Planner />
 </PrivateRoute>
 } 
 />
 <Route 
 path="/magic-capture" 
 element={
 <PrivateRoute>
 <MagicCapture />
 </PrivateRoute>
 } 
 />
 <Route 
 path="/ask-past-self" 
 element={
 <PrivateRoute>
 <AskMyPastSelf />
 </PrivateRoute>
 } 
 />
 <Route 
 path="/memory-lens" 
 element={
 <PrivateRoute>
 <MemoryLens />
 </PrivateRoute>
 } 
 />
 <Route 
 path="/life-cards" 
 element={
 <PrivateRoute>
 <LifeCards />
 </PrivateRoute>
 } 
 />
 <Route 
 path="/entry/:id" 
 element={
 <PrivateRoute>
 <JournalEntry />
 </PrivateRoute>
 } 
 />
 </Routes>
 </Router>
 </ThemeProvider>
 </AuthProvider>
 );
}
