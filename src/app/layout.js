import "./globals.css";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Turnos online | GONZALO Depilación para Hombres",
  description: "Reserva online de turnos para depilación láser masculina en GONZALO Depilación para Hombres con tecnología Soprano ICE.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
