
"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleLogout() {
    if (loading) return;

    setLoading(true);
    setMessage("");

    try {
      const response = await fetch("/api/auth/logout", {
        method: "POST",
        cache: "no-store",
      });

      if (!response.ok) {
        setMessage("La déconnexion a échoué. Réessayez.");
        setLoading(false);
        return;
      }

      // Retour direct à la page de connexion
      window.location.replace("/connexion");
    } catch {
      setMessage("Impossible de contacter le serveur.");
      setLoading(false);
    }
  }

  return (
    <div style={{ textAlign: "center" }}>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        style={{
          padding: "12px 24px",
          border: "none",
          borderRadius: 6,
          background: "#b91c1c",
          color: "#ffffff",
          cursor: loading ? "wait" : "pointer",
          fontSize: 16,
          opacity: loading ? 0.7 : 1,
        }}
      >
        {loading ? "Déconnexion..." : "Déconnexion"}
      </button>

      {message && (
        <p role="alert" style={{ color: "#b91c1c" }}>
          {message}
        </p>
      )}
    </div>
  );
}
