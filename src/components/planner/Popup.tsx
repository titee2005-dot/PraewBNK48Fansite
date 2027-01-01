"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";

export function Popup({
  name,
  tone,
  className = "",
  close,
  children,
}: {
  name: string;
  tone?: number;
  className?: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className={"pickDialog " + className}
      data-tone={tone}
      data-lenis-prevent
      ref={ref}
      aria-label={name}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <button className="pickClose" onClick={close} aria-label="ปิด">
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
