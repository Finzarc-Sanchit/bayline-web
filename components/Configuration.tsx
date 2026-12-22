"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { defaults, paints, tourer, type Configuration } from "../studio/finishes";

const key="monolith.configuration.v1";
type Store={ choice:Configuration; change:(patch:Partial<Configuration>)=>void };
const ConfigurationContext=createContext<Store | null>(null);

export function ConfigurationProvider({ids,children}:{ids:string[];children:ReactNode}) {
  const [choice,setChoice]=useState(defaults);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    try {
      const data=JSON.parse(localStorage.getItem(key) ?? "null");
      if(data && [tourer.id,...ids].includes(data.vehicle) &&
        Number.isInteger(data.paint) && paints[data.paint] &&
        Number.isFinite(data.metallic) && data.metallic>=0 && data.metallic<=1 &&
        Number.isFinite(data.roughness) && data.roughness>=.08 && data.roughness<=.85 &&
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore local preferences after hydration.
        typeof data.lights==="boolean") setChoice(data);
    } catch { /* Private browsing can disable storage. */ }
    setReady(true);
  },[ids]);
  useEffect(()=>{
    if(ready) try { localStorage.setItem(key,JSON.stringify(choice)); } catch { /* Session state remains usable. */ }
  },[choice,ready]);
  function change(patch:Partial<Configuration>) {
    setChoice(previous=>({...previous,...patch}));
  }
  return <ConfigurationContext.Provider value={{choice,change}}>{children}</ConfigurationContext.Provider>;
}

export function useConfiguration() {
  const store=useContext(ConfigurationContext);
  if (!store) throw new Error("Missing configuration provider");
  return store;
}

export function SelectedFinish() {
  const {choice}=useConfiguration();
  return <span>{choice.vehicle===tourer.id ? "Grand Tourer · "+paints[choice.paint].name : "Grand Tourer concept"}</span>;
}
