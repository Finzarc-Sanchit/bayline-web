import "@fontsource-variable/archivo/standard.css";
import "@fontsource-variable/manrope";
import "lenis/dist/lenis.css";
import "./tokens.css";
import "./globals.css";
import "./navigation.css";
import "./exhibition.css";
import "./configurator.css";
import "./comparison.css";
import "./tunnel.css";
import "./gallery.css";
import "./collection.css";
import "./enquiry.css";
import "./footer.css";
import { Runtime } from "../components/Runtime";

export const metadata = {
  title: "MONOLITH Motor Studio",
  description: "An automotive design study in silhouette, light and material.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      {/* Browser extensions can add body attributes before React hydrates. */}
      <body suppressHydrationWarning>
        <Runtime>
          {children}
        </Runtime>
      </body>
    </html>
  );
}
