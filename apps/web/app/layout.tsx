import "./globals.css";

export const metadata = {
  title: "Nurse Automation",
  description: "Care routing and scheduling"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <main className="container app-layout">{children}</main>
      </body>
    </html>
  );
}
