import { useEffect, useState } from "react";
import { canEditPost, EDIT_WINDOW_MS } from "@/lib/post-edit";
import { Link } from "@tanstack/react-router";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Eye, EyeOff, Heart, MessageCircle, Pencil, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import { POST_REACTIONS, nextReaction, type PostReaction } from "@/lib/post-reactions";
import { PhotoLightbox } from "@/components/PhotoLightbox";
import { useAccess } from "@/lib/access-control";
import { COMMENT_MODERATION_KEY, POST_MODERATION_KEY, commentView } from "@/lib/comment-moderation";

export type FeedPost = {
  id: string;
  author_id: string;
  content: string;
  image_url: string | null;
  created_at: string;
  hidden_at: string | null;
  author: { full_name: string; avatar_url: string | null; club_name: string } | null;
  likes_count: number;
  comments_count: number;
  liked_by_me: boolean;
  reaction_counts: Partial<Record<PostReaction, number>>;
  my_reaction: PostReaction | null;
};

export type FeedComment = {
  id: string;
  author_id: string;
  content: string;
  created_at: string;
  hidden_at: string | null;
  author: { full_name: string; avatar_url: string | null } | null;
};

function initials(n?: string | null) {
  return (n ?? "L").split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export function PostCard({ post, onChange }: { post: FeedPost; onChange: () => void }) {
  const { user, isAdmin } = useAuth();
  const { can } = useAccess();
  const canModerate = can(COMMENT_MODERATION_KEY, "approve");
  const canModeratePosts = can(POST_MODERATION_KEY, "approve");
  const postView = commentView(post, user?.id, canModeratePosts);
  const postHidden = postView !== "visible";
  const [showComments, setShowComments] = useState(false);
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [newComment, setNewComment] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [liking, setLiking] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const photoSrc = post.image_url
    ? post.image_url.startsWith("http")
      ? post.image_url
      : `/api/feed-image?path=${encodeURIComponent(post.image_url)}`
    : null;

  const toggleReaction = async (reaction: PostReaction) => {
    if (!user || liking) return;
    setLiking(true);
    try {
      const next = nextReaction(post.my_reaction, reaction);
      const { error } = next === null
        ? await supabase.from("post_likes").delete().eq("post_id", post.id).eq("user_id", user.id)
        : await supabase.from("post_likes").upsert({ post_id: post.id, user_id: user.id, reaction: next }, { onConflict: "post_id,user_id" });
      if (error) throw error;
      await onChange();
    } catch {
      toast.error("Não foi possível salvar sua reação. Tente novamente.");
    } finally {
      setLiking(false);
    }
  };

  const loadComments = async () => {
    setLoadingComments(true);
    const { data } = await supabase
      .from("post_comments")
      .select("id, author_id, content, created_at, hidden_at")
      .eq("post_id", post.id)
      .order("created_at", { ascending: true });
    const ids = Array.from(new Set((data ?? []).map((c) => c.author_id)));
    const { data: profs } = ids.length
      ? await supabase.from("profiles").select("id, full_name, avatar_url").in("id", ids)
      : { data: [] as any[] };
    const map = new Map((profs ?? []).map((p: any) => [p.id, p]));
    setComments((data ?? []).map((c) => ({ ...c, author: map.get(c.author_id) ?? null })) as FeedComment[]);
    setLoadingComments(false);
  };

  const openComments = async () => {
    if (!showComments) await loadComments();
    setShowComments((v) => !v);
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newComment.trim()) return;
    const { error } = await supabase.from("post_comments").insert({
      post_id: post.id, author_id: user.id, content: newComment.trim(),
    });
    if (error) return toast.error(error.message);
    setNewComment("");
    await loadComments();
    onChange();
  };

  const setCommentHidden = async (commentId: string, hidden: boolean) => {
    const { error } = await supabase.rpc("set_comment_hidden", { _comment_id: commentId, _hidden: hidden });
    if (error) return toast.error(hidden ? "Não foi possível ocultar o comentário." : "Não foi possível reexibir o comentário.");
    toast.success(hidden ? "Comentário ocultado." : "Comentário reexibido.");
    await loadComments();
    onChange();
  };

  const setPostHidden = async (hidden: boolean) => {
    if (hidden && !confirm("Ocultar esta publicação? Ela deixará de aparecer para os outros associados.")) return;
    const { error } = await supabase.rpc("set_post_hidden", { _post_id: post.id, _hidden: hidden });
    if (error) return toast.error(hidden ? "Não foi possível ocultar a publicação." : "Não foi possível reexibir a publicação.");
    toast.success(hidden ? "Publicação ocultada." : "Publicação reexibida.");
    await onChange();
  };

  const deletePost = async () => {
    if (!confirm("Apagar esta publicação?")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) return toast.error(error.message);
    toast.success("Publicação removida");
    onChange();
  };

  const canDelete = user?.id === post.author_id || isAdmin;
  const [now, setNow] = useState(() => Date.now());
  const isAuthor = user?.id === post.author_id;
  const editable = isAuthor && canEditPost(post.created_at, now);
  useEffect(() => {
    if (!isAuthor) return;
    const left = new Date(post.created_at).getTime() + EDIT_WINDOW_MS - Date.now();
    if (left <= 0) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [isAuthor, post.created_at]);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(post.content);
  useEffect(() => { if (!editable) setEditing(false); }, [editable]);
  const saveEdit = async () => {
    if (!draft.trim()) return toast.error("A publicação não pode ficar vazia");
    if (!canEditPost(post.created_at, Date.now())) { setEditing(false); return toast.error("O prazo de 3 minutos para editar terminou"); }
    const { data, error } = await supabase.from("posts").update({ content: draft.trim() }).eq("id", post.id).select("id");
    if (error) return toast.error(error.message);
    if (!data?.length) { setEditing(false); return toast.error("O prazo de 3 minutos para editar terminou"); }
    toast.success("Publicação atualizada");
    setEditing(false); onChange();
  };
  const secsLeft = Math.max(0, Math.ceil((new Date(post.created_at).getTime() + EDIT_WINDOW_MS - now) / 1000));

  if (postView === "removed") return null;

  return (
    <article className={`rounded-xl border bg-card shadow-sm ${postHidden ? "border-dashed" : ""}`}>
      <header className="flex items-start justify-between gap-3 p-4">
        <Link to="/profile/$id" params={{ id: post.author_id }} className="flex items-center gap-3 group">
          <Avatar className="h-10 w-10 ring-2 ring-gold/30">
            <AvatarImage src={post.author?.avatar_url ?? undefined} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs">{initials(post.author?.full_name)}</AvatarFallback>
          </Avatar>
          <div>
            <div className="font-semibold text-card-foreground group-hover:underline">{post.author?.full_name ?? "Associado"}</div>
            <div className="text-xs text-muted-foreground">
              {post.author?.club_name || "Lions Clube"} · {formatDistanceToNow(new Date(post.created_at), { addSuffix: true, locale: ptBR })}
            </div>
          </div>
        </Link>
        <div className="flex items-center gap-1">
        {editable && !editing && (
          <Button variant="ghost" size="sm" onClick={() => { setDraft(post.content); setEditing(true); }} className="text-muted-foreground" title="Editar (disponível por 3 minutos)">
            <Pencil className="mr-1 h-4 w-4" />
            <span className="text-xs tabular-nums">{Math.floor(secsLeft / 60)}:{String(secsLeft % 60).padStart(2, "0")}</span>
          </Button>
        )}
        {canModeratePosts && (
          <Button variant="ghost" size="sm" onClick={() => setPostHidden(!postHidden)} className="min-h-11 text-muted-foreground">
            {postHidden ? <Eye className="mr-1 h-4 w-4" /> : <EyeOff className="mr-1 h-4 w-4" />}
            {postHidden ? "Reexibir publicação" : "Ocultar publicação"}
          </Button>
        )}
        {canDelete && (
          <Button variant="ghost" size="icon" aria-label="Apagar publicação" onClick={deletePost} className="text-muted-foreground hover:text-destructive">
            <Trash2 className="h-4 w-4" />
          </Button>
        )}
        </div>
      </header>

      {postHidden && (
        <div className="mx-4 mb-3 flex items-start gap-2 rounded-lg bg-muted px-3 py-2 text-sm font-medium text-muted-foreground">
          <EyeOff className="mt-0.5 h-4 w-4 shrink-0" />
          {postView === "hidden-for-author"
            ? "Sua publicação foi ocultada pela moderação e não aparece para os outros associados."
            : "Ocultada pela moderação — os outros associados não veem esta publicação."}
        </div>
      )}
      <div className={`px-4 pb-3 ${postHidden ? "opacity-60" : ""}`}>
        {editing ? (
          <div className="space-y-2">
            <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>Cancelar</Button>
              <Button size="sm" onClick={saveEdit}>Salvar</Button>
            </div>
          </div>
        ) : (
          <p className="whitespace-pre-wrap text-card-foreground">{post.content}</p>
        )}
      </div>
      {photoSrc && (
        <div className="border-y bg-muted">
          <button
            type="button"
            onClick={() => setPhotoOpen(true)}
            aria-label="Abrir a foto em tamanho inteiro"
            className="block w-full cursor-zoom-in"
          >
            <img
              src={photoSrc}
              alt=""
              className="max-h-[520px] w-full object-cover"
            />
          </button>
        </div>
      )}
      {photoSrc && (
        <PhotoLightbox
          open={photoOpen}
          onOpenChange={setPhotoOpen}
          src={photoSrc}
          alt={`Foto da publicação de ${post.author?.full_name ?? "Associado"}`}
        />
      )}

      <div className="flex flex-wrap items-center gap-1 border-t px-2 py-1">
        <Button variant="ghost" disabled={liking} aria-pressed={post.liked_by_me} onClick={() => toggleReaction("like")} className={post.liked_by_me ? "text-destructive" : "text-muted-foreground"}>
          <Heart className={`mr-2 h-4 w-4 ${post.liked_by_me ? "fill-current" : ""}`} />
          {post.likes_count > 0 ? post.likes_count : ""} Curtir
        </Button>
        {POST_REACTIONS.filter((r) => r.key !== "like").map((reaction) => (
          <Button key={reaction.key} variant="ghost" disabled={liking} aria-label={reaction.label} title={reaction.label}
            aria-pressed={post.my_reaction === reaction.key} onClick={() => toggleReaction(reaction.key)}
            className={`min-h-11 gap-1 px-2 ${post.my_reaction === reaction.key ? "bg-primary/10 text-primary ring-1 ring-primary/30" : "text-muted-foreground"}`}>
            <span aria-hidden="true" className="text-xl">{reaction.emoji}</span>
            {(post.reaction_counts[reaction.key] ?? 0) > 0 && <span className="text-xs tabular-nums">{post.reaction_counts[reaction.key]}</span>}
          </Button>
        ))}
        <Button variant="ghost" onClick={openComments} className="text-muted-foreground">
          <MessageCircle className="mr-2 h-4 w-4" />
          {post.comments_count > 0 ? post.comments_count : ""} Comentar
        </Button>
      </div>

      {showComments && (
        <div className="space-y-3 border-t bg-muted/30 p-4">
          {loadingComments ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : comments.length === 0 ? (
            <p className="text-sm text-muted-foreground">Seja o primeiro a comentar.</p>
          ) : (
            comments.map((c) => {
              const view = commentView(c, user?.id, canModerate);
              if (view === "removed") return null;
              const hidden = view !== "visible";
              return (
                <div key={c.id} className="flex gap-2">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={c.author?.avatar_url ?? undefined} />
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs">{initials(c.author?.full_name)}</AvatarFallback>
                  </Avatar>
                  <div className={`min-w-0 flex-1 rounded-xl px-3 py-2 ${hidden ? "border border-dashed bg-muted" : "bg-card"}`}>
                    <div className="text-xs font-semibold">{c.author?.full_name ?? "Associado"}</div>
                    {hidden && (
                      <div className="mt-0.5 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                        <EyeOff className="h-3.5 w-3.5 shrink-0" />
                        {view === "hidden-for-author"
                          ? "Seu comentário foi ocultado pela moderação e não aparece para os outros associados."
                          : "Ocultado pela moderação — os outros associados não veem este comentário."}
                      </div>
                    )}
                    <div className={`text-sm break-words ${hidden ? "mt-1 text-muted-foreground" : ""}`}>{c.content}</div>
                  </div>
                  {canModerate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setCommentHidden(c.id, !hidden)}
                      className="min-h-11 shrink-0 text-muted-foreground"
                    >
                      {hidden ? <Eye className="mr-1 h-4 w-4" /> : <EyeOff className="mr-1 h-4 w-4" />}
                      {hidden ? "Reexibir" : "Ocultar"}
                    </Button>
                  )}
                </div>
              );
            })
          )}
          <form onSubmit={submitComment} className="flex gap-2">
            <Textarea
              rows={1}
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Escreva um comentário..."
              className="min-h-10 resize-none bg-card"
            />
            <Button type="submit" disabled={!newComment.trim()}>Enviar</Button>
          </form>
        </div>
      )}
    </article>
  );
}
