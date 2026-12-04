import type { Metadata } from "next";
import "maplibre-gl/dist/maplibre-gl.css";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "FlyRADAR — AR-радар самолётов",
  description:
    "Наведите телефон на небо и увидите самолёты, которые сейчас над вами. Live-данные OpenSky и AR-оверлей в браузере.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>
        <Providers>
          <div className="mx-auto flex min-h-screen w-full max-w-5xl flex-col px-4 py-6">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
