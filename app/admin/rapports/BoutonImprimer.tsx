"use client";

import styles from "./rapports.module.css";

export default function BoutonImprimer() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={styles.boutonFiltrer}
    >
      Imprimer le rapport
    </button>
  );
}