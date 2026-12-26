import { useState } from "react";
import { MessageSquare, Trash2 } from "lucide-react";
import { Avatar } from "@/components/brand/Avatar";
import { useComments, type CommentNode } from "@/lib/useComments";
import { useAuth } from "@/auth/AuthProvider";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/useAppStore";
import { InlineSpinner } from "@/components/primitives/Bits";
import { Skeleton } from "@/components/primitives/Skeleton";
import { usePostText } from "@/lib/postTranslation";

function commentTexts(tree: CommentNode[]): string[] {
  return tree.flatMap(comment => [comment.body, comment.time, ...commentTexts(comment.replies)]);
}

export function CommentThread({ releaseId, canModerate = false, onCommentPosted }: { releaseId: string; canModerate?: boolean; onCommentPosted?: () => void }) {
  const { profile, user } = useAuth();
  const pushToast = useAppStore((s) => s.pushToast);
  const { tree, post, posting, loading, loadError, postError, reload } = useComments(releaseId);
  const text = usePostText([...commentTexts(tree), loadError, postError]);
  const [draft, setDraft] = useState("");
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [postingTarget, setPostingTarget] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const submit = async () => {
    const t = draft.trim();
    if (!t) return;
    setPostingTarget("root");
    try {
      if (await post(t)) {
        setDraft("");
        onCommentPosted?.();
      }
    } finally {
      setPostingTarget(null);
    }
  };

  const submitReply = async (parentId: string) => {
    const t = replyDraft.trim();
    if (!t) return;
    setPostingTarget(parentId);
    try {
      if (await post(t, parentId)) {
        setReplyDraft("");
        setReplyTo(null);
        onCommentPosted?.();
      }
    } finally {
      setPostingTarget(null);
    }
  };

  const removeComment = async (id: string) => {
    if (!supabase) return;
    setRemovingId(id);
    try {
      const { error } = await supabase.from("comments").delete().eq("id", id);
      if (error) {
        pushToast({ title: text("Couldn't remove comment"), variant: "error" });
        return;
      }
      pushToast({ title: text("Comment removed"), variant: "info" });
      reload();
    } finally {
      setRemovingId(null);
    }
  };

  const renderNode = (c: CommentNode, depth: number) => {
    return (
      <div key={c.id} style={{ display: "flex", gap: 12, marginLeft: depth ? 44 : 0 }}>
        <Avatar name={c.author} src={c.authorId === user?.id ? profile?.avatar_url : c.avatarUrl} size={depth ? 30 : 36} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
            <span style={{ fontSize: 13.5, fontWeight: 600 }}>{c.author === "Reader" ? text("Reader") : c.author}</span>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>· {text(c.time)}</span>
          </div>
          <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.55, marginTop: 5 }}>{text(c.body)}</p>
          <div style={{ display: "flex", gap: 16, marginTop: 8 }}>
            {(canModerate || (user && c.authorId === user.id)) && (
              <button
                type="button"
                onClick={() => void removeComment(c.id)}
                disabled={removingId !== null}
                aria-busy={removingId === c.id}
                title={text(canModerate ? "Remove this comment from your release" : "Delete your comment")}
                style={{ display: "inline-flex", alignItems: "center", gap: 5, order: profile?.role === "individual" ? 1 : 0, fontSize: 12.5, color: "var(--text-muted)" }}
              >
                {removingId === c.id ? <InlineSpinner size={12} /> : profile?.role === "individual" ? null : <Trash2 size={12} />} {text(removingId === c.id ? "Removing…" : "Remove")}
              </button>
            )}
            {depth === 0 && (
              <button
                type="button"
                onClick={() => {
                  setReplyTo(replyTo === c.id ? null : c.id);
                  setReplyDraft("");
                }}
                style={{ fontSize: 12.5, color: "var(--text-muted)" }}
              >
                {text("Reply")}
              </button>
            )}
          </div>

          {replyTo === c.id && (
            <div style={{ display: "flex", gap: 10, marginTop: 12 }}>
              <Avatar name={profile?.full_name ?? undefined} src={profile?.avatar_url} size={28} />
              <div style={{ flex: 1 }}>
                <textarea
                  className="pp-input"
                  placeholder={text("Reply to {name}…", { name: c.author === "Reader" ? text("Reader") : c.author })}
                  value={replyDraft}
                  maxLength={4000}
                  onChange={(e) => setReplyDraft(e.target.value)}
                  rows={2}
                  autoFocus
                  style={{ resize: "vertical", lineHeight: 1.5, fontFamily: "inherit" }}
                />
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
                  <button type="button" onClick={() => setReplyTo(null)} className="pp-btn pp-btn-ghost" style={{ padding: "6px 12px", fontSize: 12.5 }}>
                    {text("Cancel")}
                  </button>
                  <button
                    type="button"
                    onClick={() => submitReply(c.id)}
                    disabled={posting || loading || Boolean(loadError) || !replyDraft.trim()}
                    aria-busy={postingTarget === c.id}
                    className="pp-btn pp-btn-blue"
                    style={{ padding: "6px 14px", fontSize: 12.5, opacity: posting || loading || loadError || !replyDraft.trim() ? 0.6 : 1 }}
                  >
                    {postingTarget === c.id && <InlineSpinner size={12} />} {text(postingTarget === c.id ? "Posting…" : "Reply")}
                  </button>
                </div>
              </div>
            </div>
          )}

          {c.replies.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 16 }}>
              {c.replies.map((r) => renderNode(r, depth + 1))}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 22 }}>
        <Avatar name={profile?.full_name ?? undefined} src={profile?.avatar_url} size={36} />
        <div style={{ flex: 1 }}>
          <textarea
            className="pp-input"
            placeholder={text("Add a thoughtful comment…")}
            value={draft}
            disabled={loading || Boolean(loadError)}
            maxLength={4000}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) submit();
            }}
            rows={2}
            style={{ resize: "vertical", lineHeight: 1.5, fontFamily: "inherit" }}
          />
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
            <button
              type="button"
              onClick={submit}
              disabled={posting || loading || Boolean(loadError) || !draft.trim()}
              aria-busy={postingTarget === "root"}
              className="pp-btn pp-btn-blue"
              style={{ padding: "7px 16px", fontSize: 13, opacity: posting || loading || loadError || !draft.trim() ? 0.6 : 1 }}
            >
              {postingTarget === "root" && <InlineSpinner />} {text(postingTarget === "root" ? "Posting…" : "Comment")}
            </button>
          </div>
        </div>
      </div>

      {postError && (
        <div role="alert" style={{ margin: "-10px 0 18px 48px", color: "var(--red)", fontSize: 13 }}>{text(postError)}</div>
      )}

      {loading ? (
        <div role="status" aria-label={text("Loading comments")} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[0, 1].map((item) => (
            <div key={item} style={{ display: "flex", gap: 12 }} aria-hidden="true">
              <Skeleton w={36} h={36} r={999} />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <Skeleton w={132} h={12} />
                <Skeleton w="72%" h={11} />
              </div>
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div role="alert" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14, color: "var(--text-secondary)", fontSize: 13.5 }}>
          <span>{text(loadError)}</span>
          <button type="button" className="pp-btn pp-btn-outline" onClick={reload} style={{ padding: "6px 12px", fontSize: 12.5 }}>{text("Try again")}</button>
        </div>
      ) : tree.length === 0 ? profile?.role === "individual" ? null : (
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "var(--text-muted)", fontSize: 13.5 }}>
          <MessageSquare size={15} /> {text("Be the first to comment on this release.")}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>{tree.map((c) => renderNode(c, 0))}</div>
      )}
    </div>
  );
}
