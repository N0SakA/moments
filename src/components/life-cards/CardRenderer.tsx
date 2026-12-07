import React, { forwardRef } from "react";
import { motion } from "motion/react";

export type CardTemplate = "classic" | "moment" | "reflection" | "note";

export interface CardData {
  title: string;
  text: string;
  date?: string;
  emotion?: string;
  sourceAttribution?: string; // e.g. "— From My Journal" or "— Memory Lens"

  // Reflection specific
  earlier?: string;
  later?: string;
  change?: string;
}

interface CardRendererProps {
  template: CardTemplate;
  data: CardData;
  showDate: boolean;
  showEmotion: boolean;
  showAttribution: boolean;
  accentColor?: string;
}

const CardRenderer = forwardRef<HTMLDivElement, CardRendererProps>(
  (
    {
      template,
      data,
      showDate,
      showEmotion,
      showAttribution,
      accentColor = "bg-stone-50",
    },
    ref,
  ) => {
    const renderClassic = () => (
      <div
        className={`w-full h-full p-8 md:p-12 flex flex-col ${accentColor} border border-stone-200 rounded-xl relative overflow-hidden break-words`}
        style={{ aspectRatio: "4/5" }}
      >
        {/* Decorative subtle lines */}
        <div className="absolute top-0 left-8 right-8 h-[1px] bg-stone-200" />
        <div className="absolute bottom-0 left-8 right-8 h-[1px] bg-stone-200" />

        {showEmotion && data.emotion && (
          <div className="mb-6 flex-shrink-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-500 border border-stone-200 rounded-full px-3 py-1 bg-white/50 inline-block truncate max-w-full">
              {data.emotion}
            </span>
          </div>
        )}

        <h2 className="text-2xl md:text-3xl font-serif text-stone-900 leading-tight mb-4 flex-shrink-0 line-clamp-3">
          {data.title}
        </h2>

        {showDate && data.date && (
          <p className="text-sm font-medium tracking-wide text-stone-400 mb-8 uppercase flex-shrink-0">
            {data.date}
          </p>
        )}

        <div className="flex-1 flex flex-col justify-center min-h-0">
          <p className="text-lg md:text-xl text-stone-800 leading-relaxed whitespace-pre-wrap font-serif italic overflow-hidden text-ellipsis line-clamp-[8]">
            "{data.text}"
          </p>
        </div>

        {showAttribution && data.sourceAttribution && (
          <div className="mt-8 text-right flex-shrink-0">
            <span className="text-sm font-medium tracking-wider text-stone-400 uppercase truncate max-w-full inline-block">
              {data.sourceAttribution}
            </span>
          </div>
        )}
      </div>
    );

    const renderMoment = () => (
      <div
        className={`w-full h-full p-8 md:p-12 flex flex-col justify-between ${accentColor} border-4 border-stone-900 rounded-2xl break-words`}
        style={{ aspectRatio: "1/1" }}
      >
        <div className="flex-shrink-0 min-h-0 flex flex-col">
          {showDate && data.date && (
            <p className="text-sm font-bold tracking-widest text-stone-900 mb-4 uppercase flex-shrink-0">
              {data.date}
            </p>
          )}
          <h2 className="text-3xl md:text-5xl font-black tracking-tight text-stone-900 uppercase leading-none mb-6 line-clamp-3 shrink-0">
            {data.title}
          </h2>
        </div>

        <div className="border-l-4 border-stone-900 pl-4 py-1 mb-8 flex-1 min-h-0 flex flex-col justify-center">
          <p className="text-xl md:text-2xl font-medium text-stone-800 leading-snug whitespace-pre-wrap overflow-hidden text-ellipsis line-clamp-4">
            {data.text}
          </p>
        </div>

        <div className="flex justify-between items-end flex-shrink-0 gap-4">
          {showEmotion && data.emotion ? (
            <span className="text-sm font-bold uppercase tracking-wider text-stone-900 border-2 border-stone-900 px-3 py-1 truncate max-w-[50%]">
              {data.emotion}
            </span>
          ) : (
            <div />
          )}
          {showAttribution && data.sourceAttribution && (
            <span className="text-sm font-bold tracking-wider text-stone-900 uppercase truncate text-right">
              {data.sourceAttribution}
            </span>
          )}
        </div>
      </div>
    );

    const renderReflection = () => (
      <div
        className={`w-full h-full p-8 md:p-12 flex flex-col ${accentColor} rounded-xl shadow-[inset_0_0_0_1px_rgba(0,0,0,0.1)] break-words`}
        style={{ aspectRatio: "4/5" }}
      >
        <div className="text-center mb-6 pb-6 border-b border-stone-200 flex-shrink-0">
          <span className="text-xs font-bold tracking-widest text-stone-500 uppercase mb-2 block">
            Memory Lens
          </span>
          <h2 className="text-xl md:text-2xl font-serif text-stone-900 line-clamp-2">
            {data.title}
          </h2>
        </div>

        <div className="flex-1 flex flex-col justify-center space-y-4 min-h-0">
          {data.earlier && (
            <div className="text-center min-h-0 shrink-1">
              <span className="text-xs font-bold tracking-widest text-stone-400 uppercase mb-1 block">
                Earlier
              </span>
              <p className="text-stone-600 font-serif italic text-sm md:text-base leading-relaxed line-clamp-3">
                "{data.earlier}"
              </p>
            </div>
          )}
          {data.earlier && data.later && (
            <div className="flex justify-center shrink-0 py-1">
              <div className="w-px h-4 bg-stone-300"></div>
            </div>
          )}
          {data.later && (
            <div className="text-center min-h-0 shrink-1">
              <span className="text-xs font-bold tracking-widest text-stone-400 uppercase mb-1 block">
                More Recently
              </span>
              <p className="text-stone-600 font-serif italic text-sm md:text-base leading-relaxed line-clamp-3">
                "{data.later}"
              </p>
            </div>
          )}
        </div>

        <div className="mt-6 pt-6 border-t border-stone-200 text-center flex-shrink-0">
          <span className="text-xs font-bold tracking-widest text-stone-900 uppercase mb-2 block">
            What Changed
          </span>
          <p className="text-stone-900 font-medium leading-relaxed line-clamp-3">
            {data.change || data.text}
          </p>
        </div>

        {showAttribution && data.sourceAttribution && (
          <div className="mt-6 text-center opacity-50 flex-shrink-0">
            <span className="text-xs font-bold tracking-widest uppercase truncate block">
              {data.sourceAttribution}
            </span>
          </div>
        )}
      </div>
    );

    const renderNote = () => (
      <div
        className={`w-full h-full p-8 md:p-10 flex flex-col ${accentColor} shadow-md rotate-1 origin-center break-words`}
        style={{ aspectRatio: "3/4" }}
      >
        <div className="flex-1 border border-stone-200/50 p-6 flex flex-col relative bg-white/40 overflow-hidden">
          <div className="absolute top-4 left-1/2 -translate-x-1/2 w-12 h-3 bg-stone-200/50 rounded-full" />

          <div className="mt-8 mb-6 flex flex-col gap-2 border-b border-stone-300 pb-4 flex-shrink-0">
            {showDate && data.date && (
              <span className="text-xs tracking-widest uppercase text-stone-500 font-bold block">
                {data.date}
              </span>
            )}
            <h2 className="text-xl md:text-2xl font-medium text-stone-800 leading-tight line-clamp-3">
              {data.title}
            </h2>
          </div>

          <div className="flex-1 min-h-0 flex flex-col">
            <p
              className="text-lg md:text-xl text-stone-700 leading-loose whitespace-pre-wrap relative z-10 overflow-hidden text-ellipsis line-clamp-7"
              style={{
                backgroundImage:
                  "linear-gradient(transparent 95%, #e5e7eb 95%)",
                backgroundSize: "100% 2.5rem",
                lineHeight: "2.5rem",
              }}
            >
              {data.text}
            </p>
          </div>

          <div className="mt-6 flex justify-between items-end gap-4 flex-shrink-0">
            {showEmotion && data.emotion ? (
              <span className="text-sm text-stone-500 italic truncate max-w-[50%] block">
                feeling {data.emotion.toLowerCase()}
              </span>
            ) : (
              <div />
            )}

            {showAttribution && data.sourceAttribution && (
              <span className="text-sm font-medium text-stone-400 truncate text-right block">
                {data.sourceAttribution}
              </span>
            )}
          </div>
        </div>
      </div>
    );

    return (
      <div ref={ref} className="w-full h-full bg-white relative shrink-0">
        {template === "classic" && renderClassic()}
        {template === "moment" && renderMoment()}
        {template === "reflection" && renderReflection()}
        {template === "note" && renderNote()}
      </div>
    );
  },
);

CardRenderer.displayName = "CardRenderer";

export default CardRenderer;
