import { preload } from "react-dom";
import { Footer } from "../components/Footer";
import { Tunnel } from "../components/Tunnel";
import { Preloader } from "../components/Preloader";
import { Menu } from "../components/Menu";

import { Collection } from "../components/Collection";
import { Enquiry } from "../components/Enquiry";
import { ConfigurationProvider } from "../components/Configuration";
import { Configurator } from "../components/Configurator";
import { Exhibition } from "../components/Exhibition";
import { Comparison } from "../components/Comparison";
import { Hero } from "../components/Hero";
import { EditorialGallery } from "../components/EditorialGallery";
import { editorialItems, tourerSource, poster, studyPosters, studioPosters } from "../studio/assets";
import { vehicles } from "../studio/vehicles";

const title = "MONOLITH Motor Studio";
const description = "Explore the Grand Tourer in an interactive automotive exhibition of light, material and motion.";
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const origin = process.env.SITE_URL || (host ? "https://" + host : "http://localhost:3000");
const image = studioPosters[0] || poster?.path;
const images = image ? [{ url: image, alt: "MONOLITH Grand Tourer in the studio" }] : [];

export const metadata = {
  metadataBase: new URL(origin),
  title, description,
  alternates: { canonical: "/" },
  openGraph: { title, description, siteName: title, type: "website", url: "/", images },
  twitter: { card: "summary_large_image", title, description, images },
} satisfies import("next").Metadata;

export default function Home() {
  if(poster)preload(poster.path,{as:"image",fetchPriority:"high"});
  return <ConfigurationProvider ids={vehicles.map(v=>v.id)}>
    <Preloader/>
    <Menu/>
    <main>
      <Hero model={tourerSource} poster={poster?.path}/>
      <article aria-label="Studio exhibition">
        <Exhibition model={tourerSource} posters={studyPosters} vehicles={vehicles}/>
        <Configurator model={tourerSource} posters={studioPosters} vehicles={vehicles}/>
        <Comparison vehicles={vehicles} model={tourerSource}/>
        <Tunnel model={tourerSource} vehicles={vehicles}/>
        <EditorialGallery items={editorialItems}/>
        <Collection model={tourerSource} posters={studioPosters} vehicles={vehicles}/>
        <Enquiry vehicles={vehicles} posters={studioPosters}/>
      </article>
    </main>
    <Footer model={tourerSource}/>
  </ConfigurationProvider>;
}
