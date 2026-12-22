import { test,expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.beforeEach(async({page})=>{
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/#enquiry");
  await expect(page.locator(".entry")).toHaveCount(0);
});

test("invalid demo details are linked to the first invalid control",async({page})=>{
  const form=page.locator("#enquiry form");
  const submit=form.getByRole("button",{name:/Preview demo pass/i});
  await submit.click();
  await expect(form.getByRole("alert")).toHaveCount(4);
  const customer=form.getByLabel("Customer name");
  await expect(customer).toBeFocused();
  await expect(customer).toHaveAccessibleDescription("Enter a sample name.");
  await customer.fill("Sample Driver");
  await form.getByLabel("Email").fill("bad@");
  await form.getByLabel("Phone number").fill("123");
  await form.getByLabel("Preferred date").fill("2001-01-01");
  await submit.click();
  await expect(form.getByLabel("Email")).toBeFocused();
  await expect(form.getByRole("alert")).toHaveCount(3);
  await expect(form.getByLabel("Preferred date")).toHaveAccessibleDescription(/future/);
  await form.getByRole("button",{name:/Use sample details/}).click();
  await submit.click();
  await expect(page.locator(".drive-pass h3")).toBeFocused();
});

test("pass download contains the selection only and no contact information leaves the form",async({page})=>{
  const requests:string[]=[];
  page.on("request",r=>requests.push(r.method()+" "+r.url()+" "+r.postData()));
  const panel=page.locator(".drive-panel");
  await panel.getByLabel("Selected paint").selectOption({label:"Copper"});
  await expect(page.getByLabel("Copper bodywork")).toBeChecked();
  await panel.getByLabel("Customer name").fill("Example Visitor");
  await panel.getByLabel("Email").fill("unique42@example.com");
  await panel.getByLabel("Phone number").fill("2025550147");
  await panel.getByLabel("Preferred date").fill("2099-10-01");
  await panel.getByLabel("Message").fill("PrivateNote42");
  await panel.getByText(/Preview demo pass/i).click();
  await expect(panel.getByRole("status")).toContainText("No enquiry was sent");
  const downloading=page.waitForEvent("download");
  await panel.getByText(/Download pass/i).click();
  const download=await downloading;
  const file=await readFile(await download.path(),"utf8");
  expect(file).toContain("Monolith Grand Tourer");
  expect(file).toContain("Copper");
  expect(file).toContain("2099-10-01");
  expect(file).toContain("Demonstration only");
  expect(await page.evaluate(svg=>new DOMParser().parseFromString(svg,"image/svg+xml").documentElement.localName,file)).toBe("svg");
  const storage=await page.evaluate(()=>JSON.stringify([localStorage,sessionStorage,document.cookie,location.href]));
  expect([file,storage,...requests].join(" ")).not.toMatch(/unique42|2025550147|PrivateNote42|Visitor|^POST /m);
  await panel.getByText("Start again").click();
  await expect(panel.getByLabel("Selected vehicle")).toBeFocused();
  await expect(panel.getByLabel("Email")).toHaveValue("");
  await expect(panel.getByLabel("Message")).toHaveValue("");
});

test("mobile profile changes sync without substituting another car or paint",async({page})=>{
  await page.setViewportSize({width:375,height:812});
  const panel=page.locator(".drive-panel");
  await panel.getByLabel("Selected paint").selectOption({label:"Garnet"});
  await panel.getByLabel("Selected vehicle").selectOption("ferrari-sf90-stradale");
  await expect(page.locator("#configurator h2")).toHaveText("SF90 Stradale");
  await expect(panel.getByLabel("Selected paint")).toBeDisabled();
  await expect(page.locator("#enquiry img")).toHaveCount(0);
  await panel.getByRole("button",{name:/Use sample details/}).click();
  await panel.getByText(/Preview demo pass/).click();
  await expect(panel.locator("svg")).toContainText("Ferrari SF90 Stradale");
  await expect(panel.locator("svg")).toContainText("Unavailable");
  await page.locator("#collection .button").click();
  await expect(panel.getByLabel("Selected paint")).toHaveValue("2");
  await expect(page.locator("#enquiry img")).toHaveAttribute("src",/gt-garnet/);
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(375);
});
