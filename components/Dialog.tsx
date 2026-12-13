"use client";
import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
export default function Dialog({
  children,
  title,
  close,
  wide = false,
}: {
  children: React.ReactNode;
  title: string;
  close: () => void;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    reduced = useReducedMotion();
  useEffect(() => {
    const dialog = ref.current;
    const prior = document.activeElement as HTMLElement;
    dialog?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = old;
      prior?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={"dialog " + (wide ? "wide" : "")}
      aria-labelledby="dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <motion.div
        className="dialog-sheet"
        initial={reduced ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <header className="dialog-head">
          <h2 id="dialog-title">{title}</h2>
          <button
            aria-label="Close window"
            className="icon-btn"
            onClick={close}
          >
            <X size={21} />
          </button>
        </header>
        {children}
      </motion.div>
    </dialog>
  );
}
