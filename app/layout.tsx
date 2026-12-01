import type { Metadata, Viewport } from "next"
import { Barlow, Barlow_Condensed } from "next/font/google"
import "./globals.css"
import "./viewer.css"

const display = Barlow_Condensed({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
})

const body = Barlow({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
})

export const metadata: Metadata = {
  title: "Kazekiri · Subham Maharana",
  description:
    "A walk-through 3D gallery of a Japanese katana modelled, textured and rendered in Blender by Subham Maharana, BVA 4th year.",
  openGraph: {
    title: "Kazekiri · Subham Maharana",
    description: "Walk through a 3D gallery of Kazekiri, a katana modelled in Blender, and orbit the model.",
    images: ["/works/hero.webp"],
  },
}

export const viewport: Viewport = {
  themeColor: "#0b0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  )
}
