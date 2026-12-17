import "./globals.css";

export const metadata = {
  title: "SS Mobile · Ulhasnagar",
  description:
    "One day behind the counter at SS Mobile. Read the customer, pick the phone, make the day.",
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#0b0703",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
