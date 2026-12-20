"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type RefAttributes,
} from "react";
import {
  $createParagraphNode,
  $getRoot,
  $getSelection,
  $insertNodes,
  $isElementNode,
  $isRangeSelection,
  COMMAND_PRIORITY_CRITICAL,
  FORMAT_TEXT_COMMAND,
  SELECTION_CHANGE_COMMAND,
  type LexicalEditor,
  type LexicalNode,
  type RangeSelection,
  type TextFormatType,
} from "lexical";
import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { useLexicalComposerContext } from "@lexical/react/LexicalComposerContext";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { ListPlugin } from "@lexical/react/LexicalListPlugin";
import { LinkPlugin } from "@lexical/react/LexicalLinkPlugin";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import {
  $createHeadingNode,
  $createQuoteNode,
  $isHeadingNode,
  $isQuoteNode,
  HeadingNode,
  type HeadingTagType,
  QuoteNode,
} from "@lexical/rich-text";
import {
  $isListNode,
  INSERT_ORDERED_LIST_COMMAND,
  INSERT_UNORDERED_LIST_COMMAND,
  ListItemNode,
  ListNode,
  REMOVE_LIST_COMMAND,
} from "@lexical/list";
import {
  $isLinkNode,
  AutoLinkNode,
  LinkNode,
  TOGGLE_LINK_COMMAND,
} from "@lexical/link";
import { $setBlocksType } from "@lexical/selection";
import { $findMatchingParent, mergeRegister } from "@lexical/utils";
import { $generateHtmlFromNodes, $generateNodesFromDOM } from "@lexical/html";
import { cn } from "@/lib/utils";
import { editorTheme } from "@/components/editor/theme";
import { BoldIcon } from "@/components/ui/bold";
import { ItalicIcon } from "@/components/ui/italic";
import { UnderlineIcon } from "@/components/ui/underline";
import { StrikethroughIcon } from "@/components/ui/strikethrough";
import { Heading2Icon } from "@/components/ui/heading-2";
import { Heading3Icon } from "@/components/ui/heading-3";
import { PilcrowIcon } from "@/components/ui/pilcrow";
import { ListIcon } from "@/components/ui/list";
import { ListOrderedIcon } from "@/components/ui/list-ordered";
import { TextQuoteIcon } from "@/components/ui/text-quote";
import { LinkIcon } from "@/components/ui/link";

type AnimatedIconHandle = {
  startAnimation: () => void;
  stopAnimation: () => void;
};

type AnimatedIcon = ForwardRefExoticComponent<
  { size?: number; className?: string } & RefAttributes<AnimatedIconHandle>
>;

type RichTextEditorProps = {
  id?: string;
  value: string;
  onChange: (html: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  placeholder?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
  "aria-labelledby"?: string;
};

/** Only the marks the backend sanitizer keeps are exposed in the toolbar. */
type BlockType = "paragraph" | "h2" | "h3" | "quote" | "ul" | "ol";

/** True when the HTML carries no visible text or embedded content. */
function isBlank(html: string) {
  const stripped = html
    .replace(/<(br|hr)\s*\/?>/gi, "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .trim();
  return stripped.length === 0;
}

const LINK_PATTERN = /^(https?:\/\/|mailto:)/i;

function validateUrl(url: string) {
  return LINK_PATTERN.test(url);
}

/** Replace the whole document with nodes parsed from an HTML string. */
function $replaceWithHtml(editor: LexicalEditor, html: string) {
  const root = $getRoot();
  root.clear();
  if (html && !isBlank(html)) {
    const dom = new DOMParser().parseFromString(html, "text/html");
    const nodes = $generateNodesFromDOM(editor, dom);
    root.select();
    $insertNodes(nodes);
  }
  if (root.getChildrenSize() === 0) {
    root.append($createParagraphNode());
  }
}

function $selectedNode(selection: RangeSelection): LexicalNode {
  const anchorNode = selection.anchor.getNode();
  const focusNode = selection.focus.getNode();
  if (anchorNode === focusNode) return anchorNode;
  return selection.isBackward() ? anchorNode : focusNode;
}

type ToolbarState = {
  formats: Set<TextFormatType>;
  block: BlockType;
  isLink: boolean;
};

const INITIAL_STATE: ToolbarState = {
  formats: new Set(),
  block: "paragraph",
  isLink: false,
};

function useToolbarState(editor: LexicalEditor): ToolbarState {
  const [state, setState] = useState<ToolbarState>(INITIAL_STATE);

  useEffect(() => {
    function read() {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;

      const formats = new Set<TextFormatType>();
      for (const format of [
        "bold",
        "italic",
        "underline",
        "strikethrough",
      ] as const) {
        if (selection.hasFormat(format)) formats.add(format);
      }

      const anchorNode = selection.anchor.getNode();
      const element =
        anchorNode.getKey() === "root"
          ? anchorNode
          : anchorNode.getTopLevelElementOrThrow();

      let block: BlockType = "paragraph";
      const list = $findMatchingParent(anchorNode, $isListNode);
      if ($isListNode(list)) {
        block = list.getListType() === "number" ? "ol" : "ul";
      } else if ($isHeadingNode(element)) {
        const tag = element.getTag();
        block = tag === "h2" || tag === "h3" ? tag : "paragraph";
      } else if ($isQuoteNode(element)) {
        block = "quote";
      }

      const node = $selectedNode(selection);
      const isLink = $isLinkNode(node) || $isLinkNode(node.getParent());

      setState({ formats, block, isLink });
    }

    return mergeRegister(
      editor.registerUpdateListener(({ editorState }) => editorState.read(read)),
      editor.registerCommand(
        SELECTION_CHANGE_COMMAND,
        () => {
          editor.getEditorState().read(read);
          return false;
        },
        COMMAND_PRIORITY_CRITICAL,
      ),
    );
  }, [editor]);

  return state;
}

/** Imports HTML from `value` and emits HTML back out on edits. */
function EditorBridge({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const [editor] = useLexicalComposerContext();
  // The `value` string we last imported, so we don't re-import (and reset the
  // caret) when the parent echoes our own emitted HTML back.
  const appliedValue = useRef<string | null>(null);
  // The HTML the current document exports to. Set right after an import so the
  // follow-up selection/normalization updates don't look like a real edit.
  const lastExport = useRef<string | null>(null);

  useEffect(() => {
    if (value === appliedValue.current) return;
    appliedValue.current = value;
    editor.update(() => $replaceWithHtml(editor, value ?? ""), {
      tag: "external-set",
    });
    lastExport.current = editor.read(() => {
      const html = $generateHtmlFromNodes(editor, null);
      return isBlank(html) ? "" : html;
    });
  }, [editor, value]);

  useEffect(() => {
    return editor.registerUpdateListener(({ editorState, tags }) => {
      if (tags.has("external-set")) return;
      editorState.read(() => {
        const html = $generateHtmlFromNodes(editor, null);
        const out = isBlank(html) ? "" : html;
        if (out === lastExport.current) return;
        lastExport.current = out;
        appliedValue.current = out;
        onChange(out);
      });
    });
  }, [editor, onChange]);

  return null;
}

function EditablePlugin({ disabled }: { disabled: boolean }) {
  const [editor] = useLexicalComposerContext();
  useEffect(() => {
    editor.setEditable(!disabled);
  }, [editor, disabled]);
  return null;
}

function ToolbarButton({
  active,
  disabled,
  title,
  onPress,
  icon: Icon,
}: {
  active?: boolean;
  disabled: boolean;
  title: string;
  onPress: () => void;
  icon: AnimatedIcon;
}) {
  const iconRef = useRef<AnimatedIconHandle>(null);
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      aria-pressed={active}
      disabled={disabled}
      // Keep the editor selection while clicking the toolbar.
      onMouseDown={(event) => event.preventDefault()}
      onMouseEnter={() => iconRef.current?.startAnimation()}
      onMouseLeave={() => iconRef.current?.stopAnimation()}
      onClick={onPress}
      className={cn(
        "inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50",
        active && "bg-accent text-accent-foreground",
      )}
    >
      <Icon ref={iconRef} size={16} />
    </button>
  );
}

function Toolbar({ disabled }: { disabled: boolean }) {
  const [editor] = useLexicalComposerContext();
  const state = useToolbarState(editor);

  function toggleFormat(format: TextFormatType) {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, format);
  }

  function setBlock(target: Exclude<BlockType, "ul" | "ol">) {
    editor.update(() => {
      const selection = $getSelection();
      if (!$isRangeSelection(selection)) return;
      const next = state.block === target ? "paragraph" : target;
      $setBlocksType(selection, () => {
        if (next === "quote") return $createQuoteNode();
        if (next === "h2" || next === "h3") {
          return $createHeadingNode(next as HeadingTagType);
        }
        return $createParagraphNode();
      });
    });
  }

  function toggleList(type: "ul" | "ol") {
    if (state.block === type) {
      editor.dispatchCommand(REMOVE_LIST_COMMAND, undefined);
      return;
    }
    editor.dispatchCommand(
      type === "ol" ? INSERT_ORDERED_LIST_COMMAND : INSERT_UNORDERED_LIST_COMMAND,
      undefined,
    );
  }

  function toggleLink() {
    if (state.isLink) {
      editor.dispatchCommand(TOGGLE_LINK_COMMAND, null);
      return;
    }
    const url = window.prompt("Link URL (https://…)");
    if (url === null) return;
    const trimmed = url.trim();
    if (trimmed === "") return;
    if (!validateUrl(trimmed)) {
      window.alert("Enter an http(s):// or mailto: link.");
      return;
    }
    editor.dispatchCommand(TOGGLE_LINK_COMMAND, trimmed);
  }

  return (
    <div className="flex flex-wrap items-center gap-1 border-b border-border bg-muted/40 p-1.5">
      <div className="flex items-center gap-0.5">
        <ToolbarButton
          title="Bold"
          disabled={disabled}
          active={state.formats.has("bold")}
          onPress={() => toggleFormat("bold")}
          icon={BoldIcon}
        />
        <ToolbarButton
          title="Italic"
          disabled={disabled}
          active={state.formats.has("italic")}
          onPress={() => toggleFormat("italic")}
          icon={ItalicIcon}
        />
        <ToolbarButton
          title="Underline"
          disabled={disabled}
          active={state.formats.has("underline")}
          onPress={() => toggleFormat("underline")}
          icon={UnderlineIcon}
        />
        <ToolbarButton
          title="Strikethrough"
          disabled={disabled}
          active={state.formats.has("strikethrough")}
          onPress={() => toggleFormat("strikethrough")}
          icon={StrikethroughIcon}
        />
      </div>

      <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

      <div className="flex items-center gap-0.5">
        <ToolbarButton
          title="Heading"
          disabled={disabled}
          active={state.block === "h2"}
          onPress={() => setBlock("h2")}
          icon={Heading2Icon}
        />
        <ToolbarButton
          title="Subheading"
          disabled={disabled}
          active={state.block === "h3"}
          onPress={() => setBlock("h3")}
          icon={Heading3Icon}
        />
        <ToolbarButton
          title="Paragraph"
          disabled={disabled}
          active={state.block === "paragraph"}
          onPress={() => setBlock("paragraph")}
          icon={PilcrowIcon}
        />
      </div>

      <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

      <div className="flex items-center gap-0.5">
        <ToolbarButton
          title="Bulleted list"
          disabled={disabled}
          active={state.block === "ul"}
          onPress={() => toggleList("ul")}
          icon={ListIcon}
        />
        <ToolbarButton
          title="Numbered list"
          disabled={disabled}
          active={state.block === "ol"}
          onPress={() => toggleList("ol")}
          icon={ListOrderedIcon}
        />
        <ToolbarButton
          title="Blockquote"
          disabled={disabled}
          active={state.block === "quote"}
          onPress={() => setBlock("quote")}
          icon={TextQuoteIcon}
        />
      </div>

      <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />

      <ToolbarButton
        title="Insert link"
        disabled={disabled}
        active={state.isLink}
        onPress={toggleLink}
        icon={LinkIcon}
      />
    </div>
  );
}

/**
 * A rich-text editor built on Lexical (the @shadcn-editor foundation), trimmed
 * to the marks the product "Details" field needs: headings, basic text marks,
 * lists, blockquote and links. It reads and writes an HTML string so it drops
 * into react-hook-form in place of a plain textarea.
 */
export function RichTextEditor({
  id,
  value,
  onChange,
  onBlur,
  disabled = false,
  placeholder = "Write the product details…",
  ...aria
}: RichTextEditorProps) {
  const initialConfig = useMemo(
    () => ({
      namespace: "product-details",
      theme: editorTheme,
      editable: !disabled,
      nodes: [
        HeadingNode,
        QuoteNode,
        ListNode,
        ListItemNode,
        LinkNode,
        AutoLinkNode,
      ],
      onError: (error: Error) => {
        console.error(error);
      },
    }),
    // Built once; live edibility is handled by EditablePlugin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Lexical mints editor keys with Math.random(), which Next refuses to run
  // during prerender, so the composer is client-only.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-input bg-transparent dark:bg-input/30",
          aria["aria-invalid"] && "border-destructive/60",
          disabled && "opacity-60",
        )}
      >
        <div className="h-11 border-b border-border bg-muted/40" />
        <p className="min-h-72 px-4 py-3 text-sm text-muted-foreground">
          {placeholder}
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border border-input bg-transparent dark:bg-input/30",
        aria["aria-invalid"] && "border-destructive/60",
        disabled && "opacity-60",
      )}
    >
      <LexicalComposer initialConfig={initialConfig}>
        <Toolbar disabled={disabled} />
        <div className="relative">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                id={id}
                aria-invalid={aria["aria-invalid"]}
                aria-describedby={aria["aria-describedby"]}
                aria-labelledby={aria["aria-labelledby"]}
                onBlur={onBlur}
                className="min-h-72 max-h-[40rem] overflow-y-auto px-4 py-3 text-sm leading-relaxed outline-none"
              />
            }
            placeholder={
              <p className="pointer-events-none absolute left-4 top-3 text-sm text-muted-foreground">
                {placeholder}
              </p>
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
        </div>
        <HistoryPlugin />
        <ListPlugin />
        <LinkPlugin validateUrl={validateUrl} />
        <EditorBridge value={value} onChange={onChange} />
        <EditablePlugin disabled={disabled} />
      </LexicalComposer>
    </div>
  );
}
