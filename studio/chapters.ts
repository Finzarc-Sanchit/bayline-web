export const chapters = [
  ["showroom", "Virtual showroom"],
  ["configurator", "Vehicle configurator"],
  ["performance", "Performance comparison"],
  ["aerodynamics", "Aerodynamics"],
  ["gallery", "Cinematic gallery"],
  ["collection", "Vehicle collection"],
  ["enquiry", "Test-drive enquiry"],
] as const;

export type SceneId = "hero" | (typeof chapters)[number][0];
