// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { choiceKey, clearAnalyticsStorage, expiresAt, publicPage, readChoice, saveChoice, showPage, stopAnalytics } from "./websitePrivacy";

const client = vi.hoisted(()=>({
  init:vi.fn(),capture:vi.fn(),stopSessionRecording:vi.fn(),opt_out_capturing:vi.fn(),shutdown:vi.fn()
}));
vi.mock("posthog-js",()=>({default:client}));

beforeEach(()=>{
  vi.resetAllMocks();
  vi.stubEnv("VITE_POSTHOG_HOST","https://eu.i.posthog.com");
  vi.stubEnv("VITE_POSTHOG_KEY","example");
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue({ok:true,json:async()=>({
    enabled:true,id:"visitor",token:"private",date:"2027-01-01T01:00:00Z"
  })}));
  client.init.mockReturnValue(client);
  client.shutdown.mockResolvedValue(undefined);
  history.replaceState(null,"","/?term=private#cookie");
});
afterEach(()=>{
  stopAnalytics();
  localStorage.clear();
  sessionStorage.clear();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("website privacy choices",()=>{
  it("limits collection to public pages without identifiers",()=>{
    for(const path of ["/unsubscribe","/join/token","/invite-signup","/institution-invite/token",
      "/reset-password","/profile","/inst/profile","/admin","/release/uuid"]) expect(publicPage(path)).toBe("");
    expect(publicPage("/institution/council")).toBe("/institution/:slug");
    expect(publicPage("/login")).toBe("/login");
  });

  it("cleans up old analytics and leaves necessary settings alone",()=>{
    localStorage.setItem("ph_old","v");
    localStorage.setItem("presspaper-theme","light");
    sessionStorage.setItem("ph_old","v");
    clearAnalyticsStorage();
    expect(Object.keys(localStorage)).toEqual(["presspaper-theme"]);
    expect(sessionStorage.length).toBe(0);
    showPage("/",null);
    showPage("/",saveChoice({full:false,visits:true},null));
    expect(client.init).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
    expect(readChoice()).toMatchObject({visits:true,full:false});
  });

  it("expires at six calendar months, handles month ends and rejects outdated wording",()=>{
    expect(new Date(expiresAt("2026-08-31T12:00Z")).toISOString()).toBe("2027-02-28T12:00:00.000Z");
    const accepted=saveChoice({full:true,visits:false},null);
    localStorage.setItem(choiceKey,JSON.stringify({...accepted,version:"old"}));
    expect(readChoice()).toBeNull();
    localStorage.setItem(choiceKey,JSON.stringify({...accepted,date:"2020-01-01T00:00Z"}));
    expect(readChoice()).toBeNull();
  });

  it("never uses the former US project",()=>{
    vi.stubEnv("VITE_POSTHOG_HOST","https://us.i.posthog.com");
    showPage("/",saveChoice({full:true,visits:true},null));
    expect(client.init).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("records acceptance first, masks form data and withdraws with the server-issued proof",async()=>{
    const accepted=saveChoice({full:true,visits:true},null);
    showPage("/",accepted);
    await vi.waitFor(()=>expect(client.capture).toHaveBeenCalledTimes(2));
    expect(client.capture.mock.calls[0]).toEqual(["cookies_accepted",{date:"2027-01-01T01:00:00Z",version:"1 January 2027"}]);
    expect(client.capture.mock.calls[1][1].$current_url).toBe(location.origin+"/");
    const config=client.init.mock.calls[0][1];
    expect(config).toMatchObject({api_host:"https://eu.i.posthog.com",persistence:"localStorage",
      mask_all_text:true,enable_recording_console_log:false,session_recording:{maskAllInputs:true,recordBody:false,recordHeaders:false}});
    expect(config.before_send({properties:{$current_url:"https://test.invalid/a?x=1#more"}}).properties.$current_url).toBe("https://test.invalid/a");
    localStorage.setItem("ph_old","value");
    saveChoice({full:false,visits:false},accepted);
    expect(client.stopSessionRecording).toHaveBeenCalled();
    expect(localStorage.getItem("ph_old")).toBeNull();
    expect(config.before_send({properties:{}})).toBeNull();
    expect(JSON.parse(vi.mocked(fetch).mock.calls[1][1]!.body as string)).toEqual({action:"withdraw",token:"private"});
  });
});
