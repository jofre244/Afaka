
"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

interface ModalProps {
  ouvert: boolean;
  titre: string;
  enfants: ReactNode;
  fermer: () => void;
}

export default function Modal({
  ouvert,
  titre,
  enfants,
  fermer,
}: ModalProps) {
  useEffect(() => {
    if (!ouvert) return;

    function gererClavier(evenement: KeyboardEvent) {
      if (evenement.key === "Escape") {
        fermer();
      }
    }

    document.addEventListener("keydown", gererClavier);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", gererClavier);
      document.body.style.overflow = "";
    };
  }, [ouvert, fermer]);

  if (!ouvert) return null;

  return (
    <div
      onMouseDown={(evenement) => {
        if (evenement.target === evenement.currentTarget) {
          fermer();
        }
      }}
      style={{
        position: "absolute",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
        boxSizing: "border-box",
        background: "rgba(15, 23, 42, 0.45)",
        backdropFilter: "blur(8px)",
        WebkitBackdropFilter: "blur(8px)",
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-modal"
        onMouseDown={(evenement) => evenement.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: "600px",
          maxHeight: "85vh",
          overflowY: "auto",
          boxSizing: "border-box",
          background: "#FFFFFF",
          color: "#1E293B",
          border: "3px solid #FFC107",
          borderRadius: "16px",
          boxShadow: "0 20px 60px rgba(0, 0, 0, 0.30)",
        }}
      >
        <header
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            padding: "20px 24px",
            borderBottom: "1px solid #FDE68A",
            background: "#FFFBEB",
          }}
        >
          <h2
            id="titre-modal"
            style={{
              margin: 0,
              fontSize: "21px",
              color: "#12304A",
            }}
          >
            {titre}
          </h2>

          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer la fenêtre"
            style={{
              width: "36px",
              height: "36px",
              flexShrink: 0,
              border: "none",
              borderRadius: "8px",
              background: "#FEF3C7",
              color: "#92400E",
              fontSize: "24px",
              cursor: "pointer",
            }}
          >
            ×
          </button>
        </header>

        <div style={{ padding: "24px" }}>
          {enfants}
        </div>

        <footer
          style={{
            display: "flex",
            justifyContent: "flex-end",
            padding: "0 24px 24px",
          }}
        >
          <button
            type="button"
            onClick={fermer}
            style={{
              padding: "10px 18px",
              border: "1px solid #D1D5DB",
              borderRadius: "8px",
              background: "#FFFFFF",
              color: "#334155",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Annuler
          </button>
        </footer>
      </section>
    </div>
  );
}
