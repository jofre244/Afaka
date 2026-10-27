
export default function Header() {
  return (
    <header
      style={{
        minHeight: "66px",
        padding: "14px 28px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "16px",
        background: "#ffffff",
        borderBottom: "1px solid #e2e8f0",
        boxSizing: "border-box",
      }}
    >
      <div>
        <p
          style={{
            margin: 0,
            color: "#12304a",
            fontSize: "17px",
            fontWeight: 700,
          }}
        >
          Gestion sanitaire des bénéficiaires
        </p>

        <p
          style={{
            margin: "4px 0 0",
            color: "#64748b",
            fontSize: "12px",
          }}
        >
          Administration et supervision
        </p>
      </div>

      <span
        style={{
          background: "#ccfbf1",
          color: "#115e59",
          padding: "8px 12px",
          borderRadius: "20px",
          fontSize: "12px",
          fontWeight: 700,
          whiteSpace: "nowrap",
        }}
      >
        ADMIN
      </span>
    </header>
  );
}
