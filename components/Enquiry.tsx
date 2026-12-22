"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { paints, tourer } from "../studio/finishes";
import type { Vehicle } from "../studio/vehicles";
import { useConfiguration } from "./Configuration";
import { AssetImage } from "./AssetImage";
import { Figures } from "./Exhibition";

const fields=[
  {id:"customer",label:"Customer name",type:"text"},
  {id:"email",label:"Email",type:"email"},
  {id:"phone",label:"Phone number",type:"tel"},
  {id:"date",label:"Preferred date",type:"date"},
] as const;
type Field=typeof fields[number]["id"];
type Errors=Partial<Record<Field,string>>;
type Selection={vehicle:string;paint:string;date:string};

function localDate(date=new Date()){
  return [date.getFullYear(),String(date.getMonth()+1).padStart(2,"0"),String(date.getDate()).padStart(2,"0")].join("-");
}

function validate(input:HTMLInputElement,id:Field){
  const value=input.value.trim();
  if(!value) return id==="date"?"Choose a preferred date.":"Enter a sample "+(id==="customer"?"name.":id==="email"?"email address.":"phone number.");
  if(id==="customer" && !/\p{L}/u.test(value)) return "Include a letter in the name.";
  if(id==="email" && (input.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) return "Use an address like alex@example.com.";
  if(id==="phone" && (!/^\+?[\d ().-]+$/.test(value) || !/^\d{7,15}$/.test(value.replace(/\D/g,"")))) return "Enter a phone number with 7 to 15 digits.";
  if(id==="date" && (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value<localDate())) return "Choose today or a future date.";
}

function DemoPass({selection,reset}:{selection:Selection;reset:()=>void}){
  const svg=useRef<SVGSVGElement>(null);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{heading.current?.focus();},[]);
  function download(){
    const file=new Blob([new XMLSerializer().serializeToString(svg.current!)],{type:"image/svg+xml;charset=utf-8"});
    const url=URL.createObjectURL(file);
    const link=document.createElement("a");
    link.download="monolith-demo-pass.svg";
    link.href=url;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <div className="drive-pass">
    <h3 ref={heading} tabIndex={-1}>Your demo pass is ready</h3>
    <p role="status">No enquiry was sent or drive booked. Contact fields cleared.</p>
    <svg ref={svg} viewBox="0 0 720 390" role="img" fontFamily="Arial, sans-serif"
      aria-label={`Demo pass for ${selection.vehicle}, ${selection.paint}, preferred date ${selection.date}`}>
      <rect width="720" height="390" fill="#edeae3"/>
      <path fill="#151515" d="M40 69l16-29h8L48 69zm13 0 16-29h8L61 69zm14 0 12-22 12 22h-8l-4-8-4 8z"/>
      <g fill="#151515">
        <text x="108" y="62" fontSize="20" fontWeight="bold" letterSpacing="4">MONOLITH</text>
        <text x="677" y="61" fontSize="17" textAnchor="end" letterSpacing="2">TEST DRIVE / DEMO</text>
        <path stroke="#938473" d="M40 97H680M40 300H680"/>
        <text x="40" y="168" fontSize="41">{selection.vehicle}</text>
        <g fontSize="16" letterSpacing="2" fill="#685542">
          <text x="40" y="222">PAINT</text><text x="380" y="222">PREFERRED DATE</text>
        </g>
        <text x="40" y="265" fontSize="28">{selection.paint}</text>
        <text x="380" y="265" fontSize="28">{selection.date}</text>
        <text x="40" y="350" fontSize="21">Demonstration only · No booking or admission</text>
      </g>
    </svg>
    <div className="row">
      <button className="button" onClick={download}>Download pass ↓</button>
      <button onClick={reset}>Start again</button>
    </div>
  </div>;
}

export function Enquiry({vehicles,posters}:{vehicles:Vehicle[];posters:(string|undefined)[]}){
  const {choice,change}=useConfiguration();
  const selected=vehicles.find(v=>v.id===choice.vehicle);
  const vehicle=selected?selected.manufacturer+" "+selected.model:"Monolith Grand Tourer";
  const paint=selected?"Unavailable":paints[choice.paint].name;
  const [pass,setPass]=useState<Selection|null>(null);
  const [errors,setErrors]=useState<Errors>({});
  const [today,setToday]=useState("");
  const form=useRef<HTMLFormElement>(null);
  const picker=useRef<HTMLSelectElement>(null);
  useEffect(()=>{
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Local date is unavailable during static rendering.
    setToday(localDate());
    const clear=()=>form.current?.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input,textarea")
      .forEach(control=>{control.value="";});
    window.addEventListener("pagehide",clear);
    return ()=>window.removeEventListener("pagehide",clear);
  },[]);
  if(pass && (pass.vehicle!==vehicle || pass.paint!==paint)) setPass(null);

  function field(id:Field){
    return form.current!.querySelector<HTMLInputElement>("#drive-"+id)!;
  }
  function sample(){
    const date=new Date();
    date.setDate(date.getDate()+7);
    field("customer").value="Alex Morgan";
    field("email").value="alex@example.com";
    field("phone").value="+1 202 555 0142";
    field("date").value=localDate(date);
    setErrors({});
  }
  function preview(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const issues:Errors={};
    for(const {id} of fields){
      const message=validate(field(id),id);
      if(message) issues[id]=message;
    }
    setErrors(issues);
    const first=fields.find(({id})=>issues[id]);
    if(first){
      field(first.id).focus();
      return;
    }
    setPass({vehicle,paint,date:field("date").value});
    event.currentTarget.reset();
  }
  return <section id="enquiry" data-pane="enquiry" className="dark" tabIndex={-1} aria-labelledby="enquiry-title">
    <div className="wrap drive-layout">
      <div className="drive-stage">
        <div className="heading"><p className="label"><span>07</span>Test-drive enquiry</p>
          <h2 id="enquiry-title">Private drives</h2>
        </div>
        {selected?<div className="drive-profile">
          <h3>{vehicle}</h3><p>Studio preview and paint options unavailable.</p>
          <Figures profile={selected}/>
        </div>:<figure>
          <AssetImage src={posters[choice.paint]} alt={paint+" Grand Tourer in the studio"}/>
          <figcaption>{vehicle} · {paint}</figcaption>
        </figure>}
      </div>
      <div className="drive-panel">
        {pass?<DemoPass selection={pass} reset={()=>{
          setPass(null);
          requestAnimationFrame(()=>picker.current?.focus());
        }}/>:<form ref={form} method="dialog" autoComplete="off" spellCheck={false} noValidate onSubmit={preview} aria-labelledby="enquiry-title">
          <div className="drive-intro">
            <p className="label">Portfolio demonstration</p>
            <p>Use sample details only. No contact details are saved or sent. No drive is booked.</p>
            <button type="button" onClick={sample}>Use sample details ↗</button>
          </div>
          <label>Selected vehicle
            <select ref={picker} value={choice.vehicle} onChange={e=>change({vehicle:e.target.value})}>
              <option value={tourer.id}>Monolith Grand Tourer</option>
              {vehicles.map(v=><option key={v.id} value={v.id}>{v.manufacturer} {v.model}</option>)}
            </select>
          </label>
          <label>Selected paint
            <select disabled={!!selected} value={selected?"":choice.paint} onChange={e=>change({paint:+e.target.value})}>
              {selected?<option value="">Unavailable</option>:paints.map(({name},i)=><option key={name} value={i}>{name}</option>)}
            </select>
          </label>
          {fields.map(({id,type,label})=><div key={id} className={id==="customer" || id==="date"?"drive-wide":""}>
            <label htmlFor={"drive-"+id}>{label}</label>
            <input id={"drive-"+id} type={type} required maxLength={type==="tel"?32:150}
              min={id==="date"?today:undefined}
              onFocus={id==="date"?()=>setToday(localDate()):undefined}
              aria-invalid={!!errors[id]} aria-describedby={errors[id]?"error-"+id:undefined}
              onInput={e=>{if(errors[id])setErrors({...errors,[id]:validate(e.currentTarget,id)});}}/>
            {errors[id] && <span className="drive-error" role="alert" id={"error-"+id}>{errors[id]}</span>}
          </div>)}
          <label className="drive-wide">Message (optional)
            <textarea rows={2} maxLength={500} spellCheck={false}/>
          </label>
          <button type="submit" className="button drive-wide">Preview demo pass →</button>
        </form>}
      </div>
    </div>
  </section>;
}
