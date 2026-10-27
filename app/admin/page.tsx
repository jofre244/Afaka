
export default function AdminPage() {
  return (
    <main
      style={{
        minHeight: "80vh",
        padding: "40px 24px",
        background: "#f1f5f9",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "950px",
          margin: "0 auto",
          display: "flex",
          flexDirection: "column",
          gap: "22px",
        }}
      >
        {/* Premier encadré */}
        <section
          style={{
            background: "#12304a",
            color: "#ffffff",
            padding: "28px 24px",
            borderRadius: "14px",
            borderLeft: "6px solid #14b8a6",
            boxShadow: "0 6px 18px rgba(15, 23, 42, 0.12)",
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            Espace administrateur
          </h1>
        </section>

        {/* Deuxième encadré */}
        <section
          style={{
            background: "#ffffff",
            color: "#12304a",
            padding: "30px 24px",
            borderRadius: "14px",
            border: "1px solid #cbd5e1",
            borderLeft: "6px solid #14b8a6",
            boxShadow: "0 6px 18px rgba(15, 23, 42, 0.08)",
          }}
        >
          <h2
            style={{
              margin: 0,
              fontSize: "24px",
              lineHeight: 1.5,
              fontWeight: 700,
            }}
          >
            Bienvenue dans votre espace administrateur
          </h2>

          <p
            style={{
              margin: "12px 0 0",
              color: "#64748b",
              fontSize: "16px",
              lineHeight: 1.7,
            }}
          >
            Gérez les utilisateurs et supervisez le système
            de suivi sanitaire des bénéficiaires depuis cet espace.
          </p>
        </section>
      </div>
    </main>
  );
}
