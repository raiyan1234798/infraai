import "./globals.css";
import ClientWrapper from "../components/ClientWrapper";

export const metadata = {
  title: "AI Smart Infrastructure Dashboard",
  description: "Next-gen zero-cost IoT monitoring and prediction platform.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning={true}>
        <ClientWrapper>{children}</ClientWrapper>
      </body>
    </html>
  );
}
