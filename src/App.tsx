import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { AdminConsole } from './components/AdminConsole';
import { ClientDashboard } from './components/ClientDashboard';
import { CommentsSection } from './components/CommentsSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopBar, type AppView } from './components/TopBar';
import { WizardFlow } from './components/WizardFlow';
import {
  buildWhatsappHref,
  DEVELOPER_WHATSAPP_DISPLAY,
  getPaletteById,
} from './lib/catalog';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  createSafeId,
  getOrCreateClientSessionId,
  LIMITS,
  readLocalRequests,
  saveLocalRequests,
  useDeviceType,
} from './lib/validation';
import type {
  PaletteId,
  TemplateId,
  WebsiteRequestRecord,
  WizardDraft,
} from './types/project';

function createEmptyDraft(base?: Partial<WebsiteRequestRecord>): WizardDraft {
  return {
    clientName: base?.clientName || '',
    clientEmail: base?.clientEmail || '',
    whatsapp: base?.whatsapp || '',
    projectName: '',
    projectGoal: '',
    paletteId: 'obsidian-gold',
    templateId: 'editorial-commerce',
    logoName: '',
    logoDataUrl: '',
    extraNotes: '',
    humanVerified: Boolean(base?.clientName),
  };
}

function AppShell() {
  const deviceType = useDeviceType();

  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [requests, setRequests] = useState<WebsiteRequestRecord[]>(() =>
    readLocalRequests<WebsiteRequestRecord>(),
  );
  const [activeRequestId, setActiveRequestId] = useState<string | null>(() => {
    const saved = readLocalRequests<WebsiteRequestRecord>();
    return saved[0]?.id || null;
  });

  const [view, setView] = useState<AppView>(() =>
    readLocalRequests<WebsiteRequestRecord>().length > 0 ? 'dashboard' : 'wizard',
  );
  const [wizardStep, setWizardStep] = useState(0);
  const [draft, setDraft] = useState<WizardDraft>(() => createEmptyDraft());
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    void testConnection();
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !authUser?.uid) return;
    const uid = authUser.uid;
    let cancelled = false;

    const loadOwnerRequests = async () => {
      const path = 'website_requests';
      try {
        const q = query(
          collection(db, path),
          where('ownerUid', '==', uid),
          limit(50),
        );
        const snap = await getDocs(q);
        if (cancelled || snap.empty) return;

        const cloudRows: WebsiteRequestRecord[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            clientName: String(data.clientName || ''),
            clientEmail: String(data.clientEmail || ''),
            whatsapp: String(data.whatsapp || ''),
            projectName: data.projectName ? String(data.projectName) : undefined,
            projectGoal: String(data.projectGoal || ''),
            paletteId: (data.paletteId as PaletteId) || 'obsidian-gold',
            paletteColors: Array.isArray(data.paletteColors) ? data.paletteColors : [],
            templateId: (data.templateId as TemplateId) || 'editorial-commerce',
            logoName: data.logoName ? String(data.logoName) : undefined,
            logoDataUrl: data.logoDataUrl ? String(data.logoDataUrl) : undefined,
            extraNotes: data.extraNotes ? String(data.extraNotes) : undefined,
            deviceType: data.deviceType === 'mobile' ? 'mobile' : 'desktop',
            status: data.status || 'new',
            clientSessionId: String(data.clientSessionId || ''),
            ownerUid: data.ownerUid ? String(data.ownerUid) : undefined,
            parentRequestId: data.parentRequestId ? String(data.parentRequestId) : undefined,
            createdAtMs: data.createdAt?.toMillis?.() ?? Date.now(),
            updatedAtMs: data.updatedAt?.toMillis?.() ?? Date.now(),
            syncedToCloud: true,
          };
        });

        setRequests((prev) => {
          const merged = new Map<string, WebsiteRequestRecord>();
          for (const item of prev) merged.set(item.id, item);
          for (const item of cloudRows) merged.set(item.id, item);
          const list = Array.from(merged.values()).sort(
            (a, b) => b.updatedAtMs - a.updatedAtMs,
          );
          saveLocalRequests(list);
          return list;
        });
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.LIST, path);
        } catch {
          // Keep local workspace when cloud fetch isn't allowed
        }
      }
    };

    void loadOwnerRequests();
    return () => {
      cancelled = true;
    };
  }, [authReady, authUser?.uid]);

  const handleDraftChange = (patch: Partial<WizardDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleStartNew = () => {
    setSubmitError(null);
    setDraft(createEmptyDraft());
    setWizardStep(0);
    setView('wizard');
  };

  const handleAddAnotherWebsite = (base: WebsiteRequestRecord) => {
    setSubmitError(null);
    setDraft(createEmptyDraft(base));
    setWizardStep(1);
    setView('wizard');
  };

  const handleCompleteWizard = async () => {
    setSubmitting(true);
    setSubmitError(null);

    const requestId = createSafeId('req');
    const sessionId = getOrCreateClientSessionId();
    const palette = getPaletteById(draft.paletteId);
    const nowMs = Date.now();

    const payload: Record<string, unknown> = {
      clientName: draft.clientName.trim().slice(0, LIMITS.clientNameMax),
      clientEmail: draft.clientEmail.trim().slice(0, LIMITS.clientEmailMax),
      whatsapp: draft.whatsapp.trim().slice(0, LIMITS.whatsappMax),
      projectGoal: draft.projectGoal.trim().slice(0, LIMITS.projectGoalMax),
      paletteId: draft.paletteId,
      paletteColors: palette.colors,
      templateId: draft.templateId,
      deviceType,
      status: 'new',
      clientSessionId: sessionId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (draft.projectName.trim()) {
      payload.projectName = draft.projectName.trim().slice(0, LIMITS.projectNameMax);
    }
    if (draft.logoName.trim()) {
      payload.logoName = draft.logoName.trim().slice(0, LIMITS.logoNameMax);
    }
    if (draft.logoDataUrl) {
      payload.logoDataUrl = draft.logoDataUrl;
    }
    if (draft.extraNotes.trim()) {
      payload.extraNotes = draft.extraNotes.trim().slice(0, LIMITS.extraNotesMax);
    }
    if (authUser?.uid) {
      payload.ownerUid = authUser.uid;
    }

    const path = `website_requests/${requestId}`;
    try {
      await setDoc(doc(db, 'website_requests', requestId), payload);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, path);
      } catch {
        setSubmitError('تعذر حفظ الطلب في قاعدة البيانات. يرجى المحاولة مجدداً.');
        setSubmitting(false);
        return;
      }
    }

    const record: WebsiteRequestRecord = {
      id: requestId,
      clientName: String(payload.clientName),
      clientEmail: String(payload.clientEmail),
      whatsapp: String(payload.whatsapp),
      projectName: payload.projectName ? String(payload.projectName) : undefined,
      projectGoal: String(payload.projectGoal),
      paletteId: draft.paletteId,
      paletteColors: palette.colors,
      templateId: draft.templateId,
      logoName: payload.logoName ? String(payload.logoName) : undefined,
      logoDataUrl: payload.logoDataUrl ? String(payload.logoDataUrl) : undefined,
      extraNotes: payload.extraNotes ? String(payload.extraNotes) : undefined,
      deviceType,
      status: 'new',
      clientSessionId: sessionId,
      ownerUid: authUser?.uid,
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
      syncedToCloud: true,
    };

    const nextList = [record, ...requests];
    setRequests(nextList);
    saveLocalRequests(nextList);
    setActiveRequestId(record.id);
    setDraft(createEmptyDraft(record));
    setWizardStep(0);
    setSubmitting(false);
    setView('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateRequest = async (
    requestId: string,
    updates: {
      clientName: string;
      clientEmail: string;
      whatsapp: string;
      projectName: string;
      projectGoal: string;
      paletteId: PaletteId;
      templateId: TemplateId;
      logoName: string;
      logoDataUrl: string;
      extraNotes: string;
    },
  ) => {
    const existingRecord = requests.find((r) => r.id === requestId);
    if (!existingRecord) return;

    const palette = getPaletteById(updates.paletteId);
    const nowMs = Date.now();
    const canDirectUpdate = Boolean(authUser?.uid && existingRecord.ownerUid === authUser.uid);

    if (canDirectUpdate) {
      const path = `website_requests/${requestId}`;
      try {
        await updateDoc(doc(db, 'website_requests', requestId), {
          clientName: updates.clientName.slice(0, LIMITS.clientNameMax),
          clientEmail: updates.clientEmail.slice(0, LIMITS.clientEmailMax),
          whatsapp: updates.whatsapp.slice(0, LIMITS.whatsappMax),
          projectName: updates.projectName.slice(0, LIMITS.projectNameMax),
          projectGoal: updates.projectGoal.slice(0, LIMITS.projectGoalMax),
          paletteId: updates.paletteId,
          paletteColors: palette.colors,
          templateId: updates.templateId,
          logoName: updates.logoName.slice(0, LIMITS.logoNameMax),
          logoDataUrl: updates.logoDataUrl,
          extraNotes: updates.extraNotes.slice(0, LIMITS.extraNotesMax),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    } else {
      const revisionId = createSafeId('rev');
      const path = `website_requests/${revisionId}`;
      const revPayload: Record<string, unknown> = {
        clientName: updates.clientName.slice(0, LIMITS.clientNameMax),
        clientEmail: updates.clientEmail.slice(0, LIMITS.clientEmailMax),
        whatsapp: updates.whatsapp.slice(0, LIMITS.whatsappMax),
        projectGoal: updates.projectGoal.slice(0, LIMITS.projectGoalMax),
        paletteId: updates.paletteId,
        paletteColors: palette.colors,
        templateId: updates.templateId,
        deviceType,
        status: 'new',
        clientSessionId: existingRecord.clientSessionId || getOrCreateClientSessionId(),
        parentRequestId: existingRecord.id,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (updates.projectName) {
        revPayload.projectName = updates.projectName.slice(0, LIMITS.projectNameMax);
      }
      if (updates.logoName) {
        revPayload.logoName = updates.logoName.slice(0, LIMITS.logoNameMax);
      }
      if (updates.logoDataUrl) {
        revPayload.logoDataUrl = updates.logoDataUrl;
      }
      if (updates.extraNotes) {
        revPayload.extraNotes = updates.extraNotes.slice(0, LIMITS.extraNotesMax);
      }
      if (authUser?.uid) {
        revPayload.ownerUid = authUser.uid;
      }
      try {
        await setDoc(doc(db, 'website_requests', revisionId), revPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, path);
      }
    }

    const updatedRecord: WebsiteRequestRecord = {
      ...existingRecord,
      clientName: updates.clientName,
      clientEmail: updates.clientEmail,
      whatsapp: updates.whatsapp,
      projectName: updates.projectName || undefined,
      projectGoal: updates.projectGoal,
      paletteId: updates.paletteId,
      paletteColors: palette.colors,
      templateId: updates.templateId,
      logoName: updates.logoName || undefined,
      logoDataUrl: updates.logoDataUrl || undefined,
      extraNotes: updates.extraNotes || undefined,
      updatedAtMs: nowMs,
      syncedToCloud: true,
    };

    const nextList = requests.map((item) =>
      item.id === requestId ? updatedRecord : item,
    );
    setRequests(nextList);
    saveLocalRequests(nextList);
  };

  return (
    <div className="min-h-screen vyomer-bg text-[#F7F6F2] flex flex-col">
      <TopBar
        view={view}
        hasSavedRequests={requests.length > 0}
        onNavigate={(next) => {
          setView(next);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStartNew={handleStartNew}
      />

      <div className="flex-1">
        {view === 'wizard' && (
          <WizardFlow
            draft={draft}
            step={wizardStep}
            deviceType={deviceType}
            submitting={submitting}
            submitError={submitError}
            onDraftChange={handleDraftChange}
            onStepChange={setWizardStep}
            onAdminTrigger={() => {
              setDraft((prev) => ({ ...prev, clientName: '' }));
              setView('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onComplete={handleCompleteWizard}
          />
        )}

        {view === 'dashboard' && (
          <ClientDashboard
            requests={requests}
            activeRequestId={activeRequestId}
            authUser={authUser}
            onSelectRequest={(id) => setActiveRequestId(id)}
            onAddAnotherWebsite={handleAddAnotherWebsite}
            onUpdateRequest={handleUpdateRequest}
            onGoogleSync={async () => {
              await signInWithGoogle();
            }}
            onSignOut={async () => {
              await signOutUser();
            }}
          />
        )}

        {view === 'comments' && (
          <CommentsSection
            defaultName={requests[0]?.clientName || ''}
            defaultProjectTitle={requests[0]?.projectName || ''}
          />
        )}

        {view === 'admin' && (
          <AdminConsole
            authReady={authReady}
            authUser={authUser}
            onGoogleLogin={async () => {
              await signInWithGoogle();
            }}
            onSignOut={async () => {
              await signOutUser();
            }}
            onBackToClient={() =>
              setView(requests.length > 0 ? 'dashboard' : 'wizard')
            }
          />
        )}
      </div>

      {view !== 'admin' && (
        <footer className="mt-12 border-t border-white/[0.08]">
          <div className="mx-auto max-w-[1260px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
            <p className="font-medium text-white/75" dir="ltr">
              © {new Date().getFullYear()} Vyomer site
            </p>
            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={() => {
                  setView('comments');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="hover:text-[#E5B842] transition-colors cursor-pointer"
              >
                التعليقات
              </button>
              <a
                href={buildWhatsappHref('السلام عليكم، أود التواصل معك عبر واتساب.')}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#E5B842] transition-colors font-mono"
                dir="ltr"
              >
                {DEVELOPER_WHATSAPP_DISPLAY}
              </a>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
