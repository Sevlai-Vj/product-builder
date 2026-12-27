import { useEffect, useRef, type ReactNode } from "react";

type Props = { title: string; onClose: () => void; isLow?: boolean; children: ReactNode };

export function Panel({ title, onClose, isLow, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      className={isLow ? "low" : undefined}
      aria-label={title}
      onClose={onClose}
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <form method="dialog">
        <div className="title">
          <h2>{title}</h2>
          <button>Done</button>
        </div>
        {children}
      </form>
    </dialog>
  );
}
