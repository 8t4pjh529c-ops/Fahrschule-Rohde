"use client";

import dynamic from "next/dynamic";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const LazyContactOverlay = dynamic(
  () =>
    import("@/components/ContactOverlay").then((mod) => mod.ContactOverlay),
  { ssr: false },
);

export interface ContactOverlayContextValue {
  isOpen: boolean;
  preselectedClassId: string | null;
  preselectedHolidayId: string | null;
  openOverlay: (classId?: string, holidayId?: string) => void;
  closeOverlay: () => void;
}

const ContactOverlayContext = createContext<ContactOverlayContextValue | null>(
  null,
);

interface OverlayProviderProps {
  children: ReactNode;
}

export function OverlayProvider({ children }: OverlayProviderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [preselectedClassId, setPreselectedClassId] = useState<string | null>(
    null,
  );
  const [preselectedHolidayId, setPreselectedHolidayId] = useState<
    string | null
  >(null);

  const openOverlay = useCallback((classId?: string, holidayId?: string) => {
    setPreselectedClassId(classId ?? null);
    setPreselectedHolidayId(holidayId ?? null);
    setHasOpened(true);
    setIsOpen(true);
  }, []);

  const closeOverlay = useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = useMemo<ContactOverlayContextValue>(
    () => ({
      isOpen,
      preselectedClassId,
      preselectedHolidayId,
      openOverlay,
      closeOverlay,
    }),
    [isOpen, preselectedClassId, preselectedHolidayId, openOverlay, closeOverlay],
  );

  return (
    <ContactOverlayContext.Provider value={value}>
      {children}
      {hasOpened ? <LazyContactOverlay /> : null}
    </ContactOverlayContext.Provider>
  );
}

export function useContactOverlay(): ContactOverlayContextValue {
  const ctx = useContext(ContactOverlayContext);
  if (!ctx) {
    throw new Error(
      "useContactOverlay must be used within an <OverlayProvider>.",
    );
  }
  return ctx;
}
