import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { createSafeId, formatArabicDateTime, LIMITS } from '../lib/validation';
import type { CommentRecord } from '../types/project';

interface CommentsSectionProps {
  defaultName?: string;
  defaultProjectTitle?: string;
  compact?: boolean;
}

export function CommentsSection({
  defaultName = '',
  defaultProjectTitle = '',
  compact = false,
}: CommentsSectionProps) {
  const [comments, setComments] = useState<CommentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState(defaultName);
  const [projectTitle, setProjectTitle] = useState(defaultProjectTitle);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    if (defaultName && !authorName) setAuthorName(defaultName);
  }, [defaultName, authorName]);

  useEffect(() => {
    if (defaultProjectTitle && !projectTitle) setProjectTitle(defaultProjectTitle);
  }, [defaultProjectTitle, projectTitle]);

  useEffect(() => {
    const path = 'comments';
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: CommentRecord[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          return {
            id: snap.id,
            authorName: String(data.authorName || ''),
            projectTitle: data.projectTitle ? String(data.projectTitle) : undefined,
            content: String(data.content || ''),
            ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
          };
        });
        setComments(rows);
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          setError('تعذر تحميل التعليقات حالياً.');
        }
      },
    );
    return unsubscribe;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    const name = authorName.trim();
    const body = content.trim();
    const proj = projectTitle.trim();

    if (name.length < LIMITS.authorNameMin || name.length > LIMITS.authorNameMax) {
      setError('أدخل الاسم بشكل صحيح.');
      return;
    }
    if (body.length < LIMITS.commentMin || body.length > LIMITS.commentMax) {
      setError('اكتب تعليقاً لا يقل عن 3 أحرف.');
      return;
    }

    setSubmitting(true);
    const id = createSafeId('cmt');
    const path = `comments/${id}`;
    try {
      const payload: Record<string, unknown> = {
        authorName: name.slice(0, LIMITS.authorNameMax),
        content: body.slice(0, LIMITS.commentMax),
        createdAt: serverTimestamp(),
      };
      if (proj) payload.projectTitle = proj.slice(0, LIMITS.projectTitleMax);
      if (auth.currentUser?.uid) payload.ownerUid = auth.currentUser.uid;
      await setDoc(doc(db, 'comments', id), payload);
      setContent('');
      setSuccess(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setError('تعذر نشر التعليق حالياً.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="comments"
      className={compact ? '' : 'mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-8 sm:py-12'}
    >
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="font-display text-2xl font-bold text-white">التعليقات</h2>
        <span className="text-xs font-mono tabular-nums text-[#E5B842]">
          {comments.length}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-5 rounded-[1.75rem] glass-panel p-6 space-y-4"
        >
          <input
            id="cmt-name"
            type="text"
            value={authorName}
            maxLength={LIMITS.authorNameMax}
            placeholder="الاسم"
            aria-label="الاسم"
            onChange={(e) => {
              setAuthorName(e.target.value);
              setError(null);
            }}
            className="glass-input h-11 px-4 text-sm"
          />

          <input
            id="cmt-proj"
            type="text"
            value={projectTitle}
            maxLength={LIMITS.projectTitleMax}
            placeholder="اسم المشروع (اختياري)"
            aria-label="اسم المشروع"
            onChange={(e) => setProjectTitle(e.target.value)}
            className="glass-input h-11 px-4 text-sm"
          />

          <textarea
            id="cmt-body"
            rows={4}
            value={content}
            maxLength={LIMITS.commentMax}
            placeholder="اكتب تعليقك..."
            aria-label="التعليق"
            onChange={(e) => {
              setContent(e.target.value);
              setError(null);
              setSuccess(false);
            }}
            className="glass-input p-4 text-sm resize-y"
          />

          {error && (
            <p className="rounded-2xl text-xs text-[#FCA5A5] bg-[#7F1D1D]/35 border border-[#F87171]/35 px-4 py-2.5">
              {error}
            </p>
          )}
          {success && (
            <p className="rounded-2xl text-xs text-[#BBF7D0] bg-[#14532D]/35 border border-[#86EFAC]/35 px-4 py-2.5">
              تم نشر تعليقك.
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-glass-gold w-full h-11 text-sm"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>نشر</span>
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {loading ? (
            <div className="rounded-[1.75rem] glass-panel p-10 flex items-center justify-center text-sm text-white/55 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-[#E5B842]" />
              <span>جارٍ التحميل...</span>
            </div>
          ) : comments.length === 0 ? (
            <div className="rounded-[1.75rem] glass-panel p-10 text-center text-sm text-white/55">
              <MessageSquare className="h-6 w-6 mx-auto mb-2.5 text-[#E5B842]" aria-hidden="true" />
              لا توجد تعليقات بعد.
            </div>
          ) : (
            comments.map((item) => (
              <article key={item.id} className="rounded-[1.5rem] glass-panel p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-xs text-white/55">
                    <strong className="font-display text-sm font-bold text-white">
                      {item.authorName}
                    </strong>
                    {item.projectTitle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{item.projectTitle}</span>
                      </>
                    )}
                  </div>
                  <time className="text-[11px] font-mono tabular-nums text-white/40">
                    {formatArabicDateTime(item.createdAtMs)}
                  </time>
                </div>
                <p className="text-sm text-white/80 leading-relaxed whitespace-pre-wrap">
                  {item.content}
                </p>
              </article>
            ))
          )}
        </div>
      </div>
    </section>
  );
}
