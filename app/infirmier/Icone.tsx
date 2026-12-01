import type { ReactNode } from "react";
type NomIcone =
  | "dashboard"
  | "beneficiaires"
  | "consultations"
  | "constantes"
  | "traitements"
  | "rendezvous"
  | "rapports"
  | "logout"
  | "sante";

const chemins: Record<NomIcone, ReactNode> = {
  dashboard: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
  beneficiaires: (
    <>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M2.5 20v-1.5a6.5 6.5 0 0 1 13 0V20z" />
      <path d="M16 5.2a3.5 3.5 0 0 1 0 6.6M18 14a5.5 5.5 0 0 1 3.5 5.2V20" />
    </>
  ),
  consultations: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2" />
      <path d="M9 3V2m6 1V2M8 10h8M8 14h3" />
      <path d="M14 16v4m-2-2h4" />
    </>
  ),
  constantes: (
    <>
      <path d="M3 12h4l3-7 4 14 3-7h4" />
      <circle cx="12" cy="12" r="10" />
    </>
  ),
  traitements: (
    <>
      <path d="M10 4H6a4 4 0 0 0 0 8h4z" />
      <path d="M10 4h4a4 4 0 0 1 0 8h-4z" />
      <path d="m10 4 0 8M6 16h12M9 16v4m6-4v4" />
    </>
  ),
    rapports: (
    <>
      <path d="M3 3v18h18" />
      <rect x="7" y="12" width="3" height="6" rx="0.5" />
      <rect x="13" y="8" width="3" height="10" rx="0.5" />
      <rect x="19" y="4" width="3" height="14" rx="0.5" />
    </>
  ),
  rendezvous: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18" />
      <path d="m8 15 2 2 5-5" />
    </>
  ),
  logout: (
    <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </>
  ),
  sante: (
    <>
      <path d="M12 21s-8-4.5-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11z" />
      <path d="M8 12h2l1.5-3 2 6 1.5-3H17" />
    </>
  ),
};

export default function Icone({
  nom,
  taille = 22,
}: {
  nom: NomIcone;
  taille?: number;
}) {
  return (
    <svg
      width={taille}
      height={taille}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {chemins[nom]}
    </svg>
  );
}