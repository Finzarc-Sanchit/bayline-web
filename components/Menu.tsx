"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { chapters } from "../studio/chapters";

const highlights = [
  ["showroom", "Showroom"], ["collection", "Collection"],
  ["performance", "Performance"], ["gallery", "Gallery"],
];

export function Menu() {
  const header = useRef<HTMLElement>(null);
  const menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("top");
  const [light, setLight] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main section[id]"));
    function sync() {
      const edge = header.current!.getBoundingClientRect().bottom + 2;
      const current = sections.find(section => section.getBoundingClientRect().bottom > edge);
      const bottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
      setActive(bottom ? "enquiry" : current?.id ?? "enquiry");
      setLight(!bottom && (current?.classList.contains("light") ?? false));
      setScrolled(scrollY > 8);
    }
    sync();
    const observer = new ResizeObserver(sync);
    sections.forEach(section => observer.observe(section));
    window.addEventListener("scroll", sync, { passive:true });
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
    };
  }, []);

  useEffect(() => {
    if (!open || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const context = gsap.context(() => {
      gsap.from("nav a", { y: 10, opacity: 0, stagger: .035, duration: .32, ease: "power2.out" });
    }, menu);
    return () => context.revert();
  }, [open]);

  const current = (id: string) => active === id ? "location" : undefined;
  return <>
    <header ref={header} className={light ? "light" : "dark"} data-scrolled={scrolled}>
      <div className="wrap row">
        <a className="brand" href="#top" aria-label="Monolith home" aria-current={current("top")}>
          <svg width="46" height="28" viewBox="0 0 54 30" aria-hidden="true">
            <path fill="currentColor" d="M0 28 15 2h8L8 28zm13 0L28 2h8L21 28zm13 0L39 6l14 22h-9l-5-9-5 9z"/>
          </svg>
          Monolith
        </a>
        <nav className="highlights" aria-label="Highlights">
          {highlights.map(([id,name]) => <a key={id} href={"#"+id} aria-current={current(id)}>{name}</a>)}
        </nav>
        <div className="row actions">
          <a href="#enquiry" aria-current={current("enquiry")}>Test drive <span aria-hidden="true">↗</span></a>
          <button aria-label="Studio index" aria-haspopup="dialog" aria-controls="menu"
            aria-expanded={open} onClick={() => { menu.current?.showModal(); setOpen(true); }}>
            <span className="bars" data-active={active === "configurator" || active === "aerodynamics"}/>
          </button>
        </div>
      </div>
    </header>
    <dialog id="menu" ref={menu} aria-label="Studio index" data-lenis-prevent=""
      onClose={() => setOpen(false)}
      onClick={event => { if (event.clientX < event.currentTarget.getBoundingClientRect().left) menu.current?.close(); }}>
      <div className="row">
        <span className="label">Studio index</span>
        <button onClick={() => menu.current?.close()}>Close ×</button>
      </div>
      <nav aria-label="All sections">
        {chapters.map(([id,title],i) =>
          <a key={id} href={"#"+id} aria-current={current(id)} onClick={() => menu.current?.close()}>
            <span>0{i+1}</span>{title}
          </a>)}
      </nav>
    </dialog>
  </>;
}

