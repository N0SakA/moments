import React, { useMemo, useState, useRef, useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Underline } from "@tiptap/extension-underline";
import { Highlight } from "@tiptap/extension-highlight";
import { Color } from "@tiptap/extension-color";
import { TextStyle } from "@tiptap/extension-text-style";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import DOMPurify from "dompurify";
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  Highlighter,
  Heading1,
  Heading2,
  List,
  ListOrdered,
  CheckSquare,
  Quote,
  Palette,
  Minus,
} from "lucide-react";

interface RichTextEditorProps {
  content: string;
  onChange: (html: string, text: string) => void;
  placeholder?: string;
}

export default function RichTextEditor({
  content,
  onChange,
  placeholder,
}: RichTextEditorProps) {
  const [showColorPicker, setShowColorPicker] = useState(false);
  const colorPickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        colorPickerRef.current &&
        !colorPickerRef.current.contains(event.target as Node)
      ) {
        setShowColorPicker(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const COLORS = [
    "#1c1917",
    "#dc2626",
    "#ea580c",
    "#65a30d",
    "#0284c7",
    "#7c3aed",
    "#db2777",
  ];

  const sanitizedContent = useMemo(() => {
    let c = content || "";
    // Basic heuristic to wrap plain text with newlines into paragraphs for legacy entries
    if (c && !c.includes("<") && c.includes("\n")) {
      c = c
        .split("\n")
        .map((line) => (line ? `<p>${line}</p>` : "<p></p>"))
        .join("");
    }
    return DOMPurify.sanitize(c);
  }, []); // Only parse content on mount

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
      }),
      Underline,
      Highlight.configure({ multicolor: true }),
      TextStyle,
      Color,
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
    ],
    content: sanitizedContent,
    editorProps: {
      attributes: {
        class:
          "prose prose-stone dark:prose-invert prose-lg max-w-none focus:outline-none min-h-[50vh] pb-32",
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML(), editor.getText());
    },
  });

  if (!editor) {
    return null;
  }

  const ToolbarButton = ({ onClick, isActive, children, title }: any) => (
    <button
      onClick={(e) => {
        e.preventDefault();
        onClick();
      }}
      title={title}
      className={`p-1.5 rounded flex items-center justify-center transition-colors ${
        isActive
          ? "bg-stone-200 dark:bg-stone-800 text-stone-900 dark:text-stone-100 "
          : "text-stone-500 dark:text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800 hover:text-stone-900 dark:hover:text-stone-100"
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="flex flex-col flex-1 h-full max-w-full">
      {/* Floating Toolbar */}
      <div className="sticky top-0 z-10 bg-white dark:bg-[#262626] backdrop-blur-sm border-b border-stone-100 dark:border-stone-800 py-2 mb-6 -mx-2 px-2 flex flex-wrap items-center gap-1 shadow-sm rounded-lg sm:rounded-xl">
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive("bold")}
          title="Bold"
        >
          <Bold className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive("italic")}
          title="Italic"
        >
          <Italic className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive("underline")}
          title="Underline"
        >
          <UnderlineIcon className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive("strike")}
          title="Strikethrough"
        >
          <Strikethrough className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          isActive={editor.isActive("highlight")}
          title="Highlight"
        >
          <Highlighter className="w-4 h-4" />
        </ToolbarButton>

        <div className="relative flex items-center" ref={colorPickerRef}>
          <ToolbarButton
            onClick={() => setShowColorPicker(!showColorPicker)}
            isActive={
              showColorPicker || editor.isActive("textStyle", { color: /.*/ })
            }
            title="Text Color"
          >
            <Palette className="w-4 h-4" />
          </ToolbarButton>

          {showColorPicker && (
            <div className="absolute top-full left-0 mt-1 bg-white dark:bg-[#262626] border border-stone-200 dark:border-stone-800 shadow-xl rounded-lg p-2 flex gap-1 z-50">
              {COLORS.map((color) => (
                <button
                  key={color}
                  onClick={(e) => {
                    e.preventDefault();
                    editor.chain().focus().setColor(color).run();
                    setShowColorPicker(false);
                  }}
                  className="w-6 h-6 rounded-full border border-stone-200 dark:border-stone-800 hover:scale-110 transition-transform flex-shrink-0"
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-stone-200 dark:bg-stone-800 mx-1" />

        <ToolbarButton
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 1 }).run()
          }
          isActive={editor.isActive("heading", { level: 1 })}
          title="Heading 1"
        >
          <Heading1 className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() =>
            editor.chain().focus().toggleHeading({ level: 2 }).run()
          }
          isActive={editor.isActive("heading", { level: 2 })}
          title="Heading 2"
        >
          <Heading2 className="w-4 h-4" />
        </ToolbarButton>

        <div className="w-px h-4 bg-stone-200 dark:bg-stone-800 mx-1" />

        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive("bulletList")}
          title="Bullet List"
        >
          <List className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive("orderedList")}
          title="Numbered List"
        >
          <ListOrdered className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          isActive={editor.isActive("taskList")}
          title="Checklist"
        >
          <CheckSquare className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive("blockquote")}
          title="Quote"
        >
          <Quote className="w-4 h-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          title="Divider"
        >
          <Minus className="w-4 h-4" />
        </ToolbarButton>
      </div>

      {/* Editor Area */}
      <div
        className="flex-1 overflow-y-auto cursor-text"
        onClick={() => editor.commands.focus()}
      >
        {editor.isEmpty && (
          <div className="absolute text-stone-400 dark:text-stone-500 pointer-events-none text-lg">
            {placeholder || "Start writing..."}
          </div>
        )}
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
