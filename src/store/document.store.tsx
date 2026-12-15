"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useStore } from "zustand";
import { createDocumentStore, type DocumentStore } from "./document";

const DocumentContext = createContext<DocumentStore | null>(null);

// Scope in-flight work and snapshots to the selected document, including during navigation.
export function DocumentProvider({
  children,
  initialSource,
}: {
  children: ReactNode;
  initialSource?: string;
}) {
  const [store] = useState(() => createDocumentStore(initialSource));
  return <DocumentContext value={store}>{children}</DocumentContext>;
}

export function useDocumentStore<T>(
  selector: (state: ReturnType<DocumentStore["getState"]>) => T,
) {
  const store = useContext(DocumentContext);
  if (!store) throw new Error("Missing DocumentProvider");
  return useStore(store, selector);
}
