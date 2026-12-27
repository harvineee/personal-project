"use client";

import ImageNode from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Heading3, Italic, Link2, List, ListOrdered, Minus, Quote, Redo2, Undo2, X, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, useTransition } from "react";
import { savePost } from "@/actions/sites";
import { safeUrl, slugify } from "@/lib/url";
import { Modal, UploadButton } from "./ui";

type Post = { id: string; siteId: string; title: string; slug: string; excerpt: string; category: string; cover: string; html: string; status: "draft" | "published" };

function Toolbar({ editor }: { editor: Editor }) {
  const on = useEditorState({ editor, selector: ({ editor: e }) => ({ bold: e.isActive("bold"), italic: e.isActive("italic"), h2: e.isActive("heading", { level: 2 }), h3: e.isActive("heading", { level: 3 }), ul: e.isActive("bulletList"), ol: e.isActive("orderedList"), quote: e.isActive("blockquote"), link: e.isActive("link") }) });
  const run = () => editor.chain().focus();
  const tools: [string, LucideIcon, () => void, boolean?][] = [
    ["Bold", Bold, () => run().toggleBold().run(), on.bold], ["Italic", Italic, () => run().toggleItalic().run(), on.italic],
    ["Heading", Heading2, () => run().toggleHeading({ level: 2 }).run(), on.h2], ["Small heading", Heading3, () => run().toggleHeading({ level: 3 }).run(), on.h3],
    ["Bullet list", List, () => run().toggleBulletList().run(), on.ul], ["Numbered list", ListOrdered, () => run().toggleOrderedList().run(), on.ol],
    ["Quote", Quote, () => run().toggleBlockquote().run(), on.quote], ["Line", Minus, () => run().setHorizontalRule().run()],
    ["Undo", Undo2, () => run().undo().run()], ["Redo", Redo2, () => run().redo().run()],
  ];
  return (
    <div role="toolbar" aria-label="Formatting" className="sticky top-0 z-10 flex flex-wrap items-center gap-0.5 border-b border-line bg-panel p-2">
      {tools.map(([label, Glyph, act, active]) => <button key={label} type="button" className={`btn-icon ${active ? "bg-raised text-fg" : ""}`} aria-label={label} title={label} aria-pressed={active} onClick={act}><Glyph className="size-4" /></button>)}
      <Modal button={<Link2 className="size-4" />} label="Link" title="Add a link" className={`btn-icon ${on.link ? "bg-raised text-fg" : ""}`}>
        {(close) => (
          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); const url = safeUrl(new FormData(e.currentTarget).get("url")); close(); if (url) run().extendMarkRange("link").setLink({ href: url }).run(); else run().extendMarkRange("link").unsetLink().run(); }}>
            <label className="label">Address<input name="url" className="input" autoFocus defaultValue={editor.getAttributes("link").href ?? ""} placeholder="https:// or /contact-us" /></label>
            <div className="flex items-center justify-between"><span className="text-soft">Leave empty to remove the link.</span><button className="btn btn-main">Apply</button></div>
          </form>
        )}
      </Modal>
      <span className="ml-2"><UploadButton label="Picture" onDone={(file) => run().setImage({ src: file.url, alt: "" }).run()} /></span>
    </div>
  );
}

export function PostEditor({ post, base, live }: { post: Post; base: string; live: boolean }) {
  const [draft, setDraft] = useState(post);
  const [ownSlug, setOwnSlug] = useState(!post.slug.startsWith("untitled-post"));
  const [message, setMessage] = useState<{ error?: string; ok?: string }>({});
  const [busy, start] = useTransition();
  const dirty = useRef(false);
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false } }), ImageNode],
    content: post.html,
    editorProps: { attributes: { class: "prose-post min-h-96 p-6 outline-none", "aria-label": "Article" } },
    onUpdate: () => { dirty.current = true; },
  });
  const set = (patch: Partial<Post>) => { dirty.current = true; setMessage({}); setDraft((d) => ({ ...d, ...patch })); };
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    addEventListener("beforeunload", warn);
    return () => removeEventListener("beforeunload", warn);
  }, []);

  const save = (status: "draft" | "published") => start(async () => {
    const { title, slug, excerpt, category, cover } = draft;
    const result = await savePost(post.id, { title, slug, excerpt, category, cover, html: editor?.getHTML() ?? "" }, status);
    if (result.error) return setMessage(result);
    dirty.current = false;
    setDraft((d) => ({ ...d, slug: result.slug!, status }));
    setMessage({ ok: status === "published" ? "Published. Your blog page is up to date." : "Draft saved." });
  });

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_19rem]">
      <div className="card min-w-0">
        <input className="w-full bg-transparent px-6 pt-6 pb-4 text-3xl font-semibold tracking-tight placeholder:text-soft/60" placeholder="Post title" aria-label="Post title" maxLength={200} value={draft.title} onChange={(e) => set({ title: e.target.value, ...(ownSlug ? {} : { slug: slugify(e.target.value) }) })} />
        {editor && <Toolbar editor={editor} />}
        <EditorContent editor={editor} />
      </div>
      <div className="flex flex-col gap-4 lg:sticky lg:top-6">
        <div className="card flex flex-col gap-3 p-4">
          <p className="flex items-center gap-2">Status <span className={`tag ${draft.status === "draft" ? "tag-draft" : ""}`}>{draft.status === "draft" ? "Draft" : "Published"}</span></p>
          <button type="button" className="btn btn-main" disabled={busy} onClick={() => save("published")}>{draft.status === "published" ? "Update post" : "Publish"}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => save("draft")}>{draft.status === "published" ? "Unpublish to draft" : "Save draft"}</button>
          {message.error && <p role="alert" className="text-bad">{message.error}</p>}
          {message.ok && <p role="status" className="text-good">{message.ok}</p>}
          {draft.status === "published" && live && <a className="underline" href={`${base}/${draft.slug}`} target="_blank">View post</a>}
        </div>
        <div className="card flex flex-col gap-4 p-4">
          <label className="label">Address<input className="input" value={draft.slug} onChange={(e) => { setOwnSlug(true); set({ slug: e.target.value }); }} onBlur={(e) => set({ slug: slugify(e.target.value) })} /></label>
          <label className="label">Category<input className="input" value={draft.category} maxLength={60} placeholder="Marketing" onChange={(e) => set({ category: e.target.value })} /></label>
          <label className="label">Summary<textarea className="input" rows={4} maxLength={400} placeholder="Shown in the blog list and in search results" value={draft.excerpt} onChange={(e) => set({ excerpt: e.target.value })} /></label>
          <div className="label">Cover picture
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {draft.cover && <span className="relative"><img src={draft.cover} alt="" className="aspect-video w-full rounded-lg object-cover" /><button type="button" className="btn-icon absolute top-2 right-2 bg-panel" aria-label="Remove cover" onClick={() => set({ cover: "" })}><X className="size-4" /></button></span>}
            <UploadButton label={draft.cover ? "Replace" : "Upload"} onDone={(file) => set({ cover: file.url })} />
          </div>
        </div>
      </div>
    </div>
  );
}
