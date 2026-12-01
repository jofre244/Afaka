
"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";

interface ModalProps {
  ouvert: boolean;
  titre: string;
  enfants: ReactNode;
  fermer: () => void;
}

function CloseIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function WindowIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="3" />
      <path d="M3 9h18" />
      <path d="M7 6.5h.01M10 6.5h.01" />
    </svg>
  );
}

export default function Modal({
  ouvert,
  titre,
  enfants,
  fermer,
}: ModalProps) {
  useEffect(() => {
    if (!ouvert) return;

    const ancienOverflow = document.body.style.overflow;

    function gererClavier(evenement: KeyboardEvent) {
      if (evenement.key === "Escape") {
        fermer();
      }
    }

    document.addEventListener("keydown", gererClavier);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", gererClavier);
      document.body.style.overflow = ancienOverflow;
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
        position: "fixed",
        inset: 0,
        zIndex: 2000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
        boxSizing: "border-box",
        background: "rgba(39, 17, 24, 0.48)",
        backdropFilter: "blur(7px)",
        WebkitBackdropFilter: "blur(7px)",
        animation: "afakaModalFond 0.18s ease-out",
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="titre-modal"
        onMouseDown={(evenement) => evenement.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 540,
          maxHeight: "min(84dvh, 720px)",
          overflowY: "auto",
          boxSizing: "border-box",
          background: "rgba(255, 252, 245, 0.98)",
          color: "#4A2630",
          border: "1.5px solid #E6C66B",
          borderRadius: 18,
          boxShadow: "0 24px 70px rgba(35, 10, 18, 0.28)",
          animation: "afakaModalEntree 0.22s ease-out",
        }}
      >
        {/* En-tête de la fenêtre */}
        <header
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            padding: "15px 18px",
            borderBottom: "1px solid #F0DDA9",
            background: "rgba(255, 248, 231, 0.97)",
            backdropFilter: "blur(10px)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 11,
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 39,
                height: 39,
                flexShrink: 0,
                borderRadius: 12,
                border: "1px solid #E6C66B",
                background: "#FFF0D0",
                color: "#AD2039",
              }}
            >
              <WindowIcon />
            </div>

            <h2
              id="titre-modal"
              style={{
                margin: 0,
                fontSize: 18,
                lineHeight: 1.35,
                fontWeight: 800,
                color: "#AD2039",
                overflowWrap: "anywhere",
              }}
            >
              {titre}
            </h2>
          </div>

          <button
            type="button"
            onClick={fermer}
            aria-label="Fermer la fenêtre"
            title="Fermer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 36,
              height: 36,
              flexShrink: 0,
              border: "1px solid #E9B7BE",
              borderRadius: 10,
              background: "#FFF1F2",
              color: "#AD2039",
              cursor: "pointer",
            }}
          >
            <CloseIcon />
          </button>
        </header>

        {/* Contenu du formulaire */}
        <div
          style={{
            padding: "18px",
          }}
        >
          {enfants}
        </div>

        {/* Pied de la fenêtre */}
        <footer
          style={{
            display: "flex",
            justifyContent: "flex-end",
            padding: "0 18px 18px",
          }}
        >
          <button
            type="button"
            onClick={fermer}
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              padding: "9px 15px",
              border: "1px solid #E6C66B",
              borderRadius: 9,
              background: "#FFFFFF",
              color: "#6E3440",
              fontSize: 12,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <CloseIcon />
            Annuler
          </button>
        </footer>
      </section>

      <style>{`
        @keyframes afakaModalFond {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes afakaModalEntree {
          from {
            opacity: 0;
            transform: translateY(8px) scale(0.985);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          * {
            animation: none !important;
          }
        }
      `}</style>
    </div>
  );
}