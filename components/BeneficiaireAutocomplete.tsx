
"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./BeneficiaireAutocomplete.module.css";

export type BeneficiaireOption = {
  id: number;
  numeroDossier: string;
  nom: string;
  prenom: string;
  classe?: string | null;
};

type Props = {
  beneficiaires: BeneficiaireOption[];
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
};

function normaliser(texte: string) {
  return texte
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export default function BeneficiaireAutocomplete({
  beneficiaires,
  value,
  onChange,
  disabled = false,
  placeholder = "Rechercher par nom, prénom ou numéro de dossier...",
}: Props) {
  const [recherche, setRecherche] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const [indexActif, setIndexActif] = useState(0);
  const saisieEnCours = useRef(false);

  useEffect(() => {
    if (saisieEnCours.current) {
      saisieEnCours.current = false;
      return;
    }

    const selection = beneficiaires.find(
      (b) => String(b.id) === value
    );

    setRecherche(
      selection
        ? `${selection.numeroDossier} — ${selection.prenom} ${selection.nom}`
        : ""
    );
  }, [value, beneficiaires]);

  const terme = normaliser(recherche);

  const resultats = terme
    ? beneficiaires
        .filter((b) => {
          const identite = normaliser(
            `${b.prenom} ${b.nom} ${b.nom} ${b.prenom} ${b.numeroDossier}`
          );

          return identite.includes(terme);
        })
        .slice(0, 8)
    : [];

  function selectionner(b: BeneficiaireOption) {
    saisieEnCours.current = false;
    setRecherche(
      `${b.numeroDossier} — ${b.prenom} ${b.nom}`
    );
    onChange(String(b.id));
    setOuvert(false);
    setIndexActif(0);
  }

  function modifierRecherche(texte: string) {
    saisieEnCours.current = true;
    setRecherche(texte);
    onChange("");
    setOuvert(true);
    setIndexActif(0);
  }

  function gererClavier(
    event: React.KeyboardEvent<HTMLInputElement>
  ) {
    if (event.key === "ArrowDown" && resultats.length > 0) {
      event.preventDefault();
      setOuvert(true);
      setIndexActif((index) =>
        Math.min(index + 1, resultats.length - 1)
      );
    }

    if (event.key === "ArrowUp" && resultats.length > 0) {
      event.preventDefault();
      setIndexActif((index) => Math.max(index - 1, 0));
    }

    if (event.key === "Enter" && ouvert && resultats.length > 0) {
      event.preventDefault();
      selectionner(resultats[indexActif]);
    }

    if (event.key === "Escape") {
      setOuvert(false);
    }
  }

  return (
    <div className={styles.conteneur}>
      <input
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={ouvert && resultats.length > 0}
        aria-controls="liste-beneficiaires"
        value={recherche}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        onFocus={() => setOuvert(true)}
        onChange={(event) => modifierRecherche(event.target.value)}
        onKeyDown={gererClavier}
        onBlur={() => setOuvert(false)}
      />

      {ouvert && terme && (
        <div
          id="liste-beneficiaires"
          className={styles.suggestions}
          role="listbox"
        >
          {resultats.length > 0 ? (
            resultats.map((b, index) => (
              <button
                key={b.id}
                type="button"
                role="option"
                aria-selected={index === indexActif}
                className={
                  index === indexActif
                    ? styles.suggestionActive
                    : styles.suggestion
                }
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => selectionner(b)}
              >
                <strong>
                  {b.prenom} {b.nom}
                </strong>
                <span>
                  {b.numeroDossier}
                  {b.classe ? ` · ${b.classe}` : ""}
                </span>
              </button>
            ))
          ) : (
            <p className={styles.aucunResultat}>
              Aucun bénéficiaire correspondant.
            </p>
          )}
        </div>
      )}
    </div>
  );
}