
import type { ReactNode } from "react";
import Sidebar from "../../components/admin/Sidebar";
import Header from "../../components/admin/Header";

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div
      className="adminLayout"
      style={{
        position: "relative",
        isolation: "isolate",
        display: "flex",
        width: "100%",
        maxWidth: "100%",
        height: "100dvh",
        margin: 0,
        padding: 0,
        overflow: "hidden",
        background: "#FFF8E7",
        color: "#4A2630",
        fontFamily: "Arial, Helvetica, sans-serif",
        boxSizing: "border-box",
      }}
    >
      {/* Photo de fond éclaircie et floutée */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: "-8px",
          zIndex: -2,
          backgroundImage: "url('/fond-afaka.jpg')",
          backgroundPosition: "center",
          backgroundSize: "cover",
          backgroundRepeat: "no-repeat",
          filter: "none",
          transform: "scale(1.02)",
        }}
      />

      {/* Voile blanc crème comme sur la connexion */}
      <div
        aria-hidden="true"
        style={{
          position: "fixed",
          inset: 0,
          zIndex: -1,
          background: "transparent",
          pointerEvents: "none",
        }}
      />

      <Sidebar />

      <div
        className="adminZone"
        style={{
          flex: "1 1 0",
          width: 0,
          minWidth: 0,
          height: "100dvh",
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          background: "transparent",
          boxSizing: "border-box",
        }}
      >
        <Header />

        <main
          className="adminMain"
          style={{
            flex: 1,
            width: "100%",
            minWidth: 0,
            minHeight: 0,
            maxWidth: "100%",
            padding: "16px",
            overflowX: "hidden",
            overflowY: "auto",
            boxSizing: "border-box",
            background: "transparent",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}