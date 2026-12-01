
function HeaderIcon() {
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
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
      <path d="M12 8v8M8 12h8" />
    </svg>
  );
}

export default function Header() {
  return (
    <header
      style={{
        width: "100%",
        minWidth: 0,
        minHeight: 62,
        padding: "10px 20px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexWrap: "wrap",
        gap: 10,
        background: "rgba(255, 248, 231, 0.94)",
        borderBottom: "1px solid #E6C66B",
        boxShadow: "0 3px 12px rgba(74, 38, 48, 0.04)",
        boxSizing: "border-box",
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
            width: 38,
            height: 38,
            flexShrink: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#AD2039",
            background: "#FFF0D0",
            border: "1px solid #E6C66B",
            borderRadius: 11,
          }}
        >
          <HeaderIcon />
        </div>

        <div style={{ minWidth: 0 }}>
          <h1
            style={{
              margin: 0,
              color: "#AD2039",
              fontSize: 16,
              lineHeight: 1.35,
              fontWeight: 800,
              overflowWrap: "anywhere",
            }}
          >
            Gestion sanitaire des bénéficiaires
          </h1>

          <p
            style={{
              margin: "3px 0 0",
              color: "#8B6A19",
              fontSize: 11,
            }}
          >
            Administration et supervision
          </p>
        </div>
      </div>

      <div
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          padding: "7px 11px",
          borderRadius: 20,
          background: "#AD2039",
          color: "#FFFFFF",
          border: "1px solid #E6C66B",
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: 0.6,
          whiteSpace: "nowrap",
          flexShrink: 0,
        }}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="8" r="4" />
          <path d="M5 21v-2a7 7 0 0 1 14 0v2" />
        </svg>
        ADMIN
      </div>
    </header>
  );
}