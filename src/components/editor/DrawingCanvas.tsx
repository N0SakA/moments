import React, { useRef, useState, useEffect } from 'react';
import { Eraser, Pen, Trash2, Undo2 } from 'lucide-react';

interface Point { x: number; y: number; }
interface Stroke {
  points: Point[];
  color: string;
  size: number;
  tool: 'pen' | 'eraser';
}

interface DrawingCanvasProps {
  initialData?: string;
  onChange: (data: string) => void;
  readOnly?: boolean;
}

export default function DrawingCanvas({ initialData, onChange, readOnly = false }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  
  const [color, setColor] = useState('#1c1917'); // stone-900
  const [size, setSize] = useState(3);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [isDrawing, setIsDrawing] = useState(false);
  
  // Parse initialData
  useEffect(() => {
    if (initialData && strokes.length === 0) {
      try {
        const parsed = JSON.parse(initialData);
        if (Array.isArray(parsed)) {
          setStrokes(parsed);
        }
      } catch (e) {
        console.error('Failed to parse drawing data', e);
      }
    }
  }, [initialData]);
  
  // Resize canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    
    // Set internal resolution based on CSS display size
    const rect = container.getBoundingClientRect();
    if (canvas.width !== rect.width || canvas.height !== rect.height) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
    redraw();
  }, [strokes, currentStroke]);
  
  const redraw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    const allStrokes = currentStroke ? [...strokes, currentStroke] : strokes;
    
    for (const stroke of allStrokes) {
      if (stroke.points.length === 0) continue;
      
      if (stroke.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = stroke.color;
      }
      
      ctx.lineWidth = stroke.size;
      
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  };
  
  const getCoordinates = (e: React.MouseEvent | React.TouchEvent): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    
    if ('touches' in e) {
      return {
        x: e.touches[0].clientX - rect.left,
        y: e.touches[0].clientY - rect.top,
      };
    } else {
      return {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      };
    }
  };
  
  const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
    if (readOnly) return;
    e.preventDefault(); // prevent scrolling on touch
    const point = getCoordinates(e);
    if (!point) return;
    
    setIsDrawing(true);
    setCurrentStroke({
      points: [point],
      color,
      size,
      tool
    });
  };
  
  const draw = (e: React.MouseEvent | React.TouchEvent) => {
    if (!isDrawing || readOnly || !currentStroke) return;
    e.preventDefault();
    const point = getCoordinates(e);
    if (!point) return;
    
    setCurrentStroke({
      ...currentStroke,
      points: [...currentStroke.points, point]
    });
  };
  
  const endDrawing = () => {
    if (!isDrawing || !currentStroke) return;
    setIsDrawing(false);
    
    const newStrokes = [...strokes, currentStroke];
    setStrokes(newStrokes);
    setCurrentStroke(null);
    onChange(JSON.stringify(newStrokes));
  };
  
  const handleClear = () => {
    setStrokes([]);
    onChange(JSON.stringify([]));
  };
  
  const handleUndo = () => {
    if (strokes.length === 0) return;
    const newStrokes = strokes.slice(0, -1);
    setStrokes(newStrokes);
    onChange(JSON.stringify(newStrokes));
  };
  
  return (
    <div className="flex flex-col gap-3">
      {!readOnly && (
        <div className="flex flex-wrap items-center gap-2 p-2 bg-stone-50 dark:bg-stone-900 border border-stone-200 dark:border-stone-800 rounded-lg">
          <button
            onClick={() => setTool('pen')}
            className={`p-2 rounded-md transition-colors ${tool === 'pen' ? 'bg-stone-200 dark:bg-stone-700 text-stone-900 dark:text-stone-100' : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
            title="Pen"
          >
            <Pen className="w-4 h-4" />
          </button>
          <button
            onClick={() => setTool('eraser')}
            className={`p-2 rounded-md transition-colors ${tool === 'eraser' ? 'bg-stone-200 dark:bg-stone-700 text-stone-900 dark:text-stone-100' : 'text-stone-500 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
            title="Eraser"
          >
            <Eraser className="w-4 h-4" />
          </button>
          
          <div className="h-6 w-px bg-stone-300 dark:bg-stone-700 mx-1" />
          
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="w-8 h-8 rounded cursor-pointer border-0 p-0"
            disabled={tool === 'eraser'}
          />
          
          <div className="flex items-center gap-1 mx-2">
            {[2, 4, 8, 12].map(s => (
              <button
                key={s}
                onClick={() => setSize(s)}
                className={`w-6 h-6 flex items-center justify-center rounded-full transition-colors ${size === s ? 'bg-stone-200 dark:bg-stone-700' : 'hover:bg-stone-100 dark:hover:bg-stone-800'}`}
              >
                <div 
                  className="bg-current rounded-full" 
                  style={{ width: s, height: s, opacity: size === s ? 1 : 0.5 }}
                />
              </button>
            ))}
          </div>
          
          <div className="flex-1" />
          <div className="h-6 w-px bg-stone-300 dark:bg-stone-700 mx-1" />
          
          <button
            onClick={handleUndo}
            disabled={strokes.length === 0}
            className="p-2 text-stone-500 hover:text-stone-900 dark:hover:text-stone-100 hover:bg-stone-100 dark:hover:bg-stone-800 rounded-md transition-colors disabled:opacity-50"
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          
          <button
            onClick={handleClear}
            className="p-2 text-stone-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-md transition-colors"
            title="Clear Canvas"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
      
      <div 
        ref={containerRef}
        className="w-full aspect-[4/3] bg-white dark:bg-[#1A1A1A] border border-stone-200 dark:border-stone-800 rounded-xl overflow-hidden cursor-crosshair touch-none shadow-sm"
      >
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={endDrawing}
          onMouseOut={endDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={endDrawing}
          onTouchCancel={endDrawing}
          className="w-full h-full block"
        />
      </div>
    </div>
  );
}
