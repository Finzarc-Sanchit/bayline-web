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
import { editorialItems, heroModel, poster, studyPosters, studioPosters } from "../studio/assets";
import { vehicles } from "../studio/vehicles";

export default function Home() {
  return <ConfigurationProvider ids={vehicles.map(v=>v.id)}>
    <Preloader/>
    <Menu/>
    <main>
      <Hero model={heroModel?.path} poster={poster?.path}/>
      <article aria-label="Studio exhibition">
        <Exhibition model={heroModel?.path} posters={studyPosters} vehicles={vehicles}/>
        <Configurator model={heroModel?.path} posters={studioPosters} vehicles={vehicles}/>
        <Comparison vehicles={vehicles} model={heroModel?.path}/>
        <Tunnel model={heroModel?.path} vehicles={vehicles}/>
        <EditorialGallery items={editorialItems}/>
        <Collection model={heroModel?.path} posters={studioPosters} vehicles={vehicles}/>
        <Enquiry vehicles={vehicles} posters={studioPosters}/>
      </article>
    </main>
    <Footer model={heroModel?.path}/>
  </ConfigurationProvider>;
}
