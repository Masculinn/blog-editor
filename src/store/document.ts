import { createStore } from "zustand/vanilla";

export type SyncStatus = "loading" | "syncing" | "synced" | "error";
type Snapshot = { hash: string; source: string };
type DocumentState = {
  snapshot: Snapshot | null;
  status: SyncStatus;
  savedSource: string | undefined;
  isSaving: boolean;
  beginSave: (snapshot: Snapshot) => boolean;
  finishSave: (source?: string) => void;
  setStatus: (status: SyncStatus) => void;
  publish: (snapshot: Snapshot) => void;
};

export function createDocumentStore(initialSource?: string) {
  return createStore<DocumentState>((set, get) => ({
    savedSource: initialSource,
    isSaving: false,
    beginSave: (snapshot) => {
      const state = get();
      if (
        state.isSaving ||
        state.status !== "synced" ||
        state.snapshot !== snapshot ||
        state.savedSource === snapshot.source
      )
        return false;
      set({ isSaving: true });
      return true;
    },
    finishSave: (source) =>
      set((state) => ({
        isSaving: false,
        savedSource: source ?? state.savedSource,
      })),
    snapshot: null,
    status: "loading",
    setStatus: (status) =>
      set((state) => (state.status === status ? state : { status })),
    publish: (snapshot) => set({ snapshot, status: "synced" }),
  }));
}

export type DocumentStore = ReturnType<typeof createDocumentStore>;
