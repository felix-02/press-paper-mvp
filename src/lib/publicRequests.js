import kinds from "../data/institutionKinds.json" with { type:"json" };

export const fieldsFor = type => type === "updates" ? ["email"] :
  ["institution","category",...(type === "account" ? ["website"] : []),"name","email"];

function domain(value) {
  const labels = value.split(".");
  return labels.length > 1 && !/^\d+$/.test(labels.at(-1)) &&
    labels.every(s => /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(s));
}

function website(value) {
  if (/\s|\\/.test(value) || !/^(https?:\/\/)?[^:/?#]+/i.test(value)) return false;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : "https://" + value);
    return !url.username && !url.password && domain(url.hostname);
  } catch {
    return false;
  }
}

export function fieldError(field, input) {
  const value = typeof input === "string" ? input.trim() : "";
  if (field === "category") return kinds.some(k => k.name === value) ? "" : "Please select a category.";
  if (field === "email" && value) {
    const [local,host,...extra] = value.split("@");
    if (!local || !host || extra.length || /[\s<>,;()[\]\\"]/.test(value) || /^\.|\.$|\.\./.test(local)
      || value.length > 254 || !domain(host)) return "Please check your email address.";
  }
  if (!value || /[\u0000-\u001f\u007f]/.test(value)) return "Please fill in this field.";
  if (field === "website" && (!website(value) || value.length > 2048)) return "Please check your website address.";
  return field !== "website" && value.length > 254 ? "Please shorten this field." : "";
}
