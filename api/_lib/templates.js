import company from "../../src/data/company.json" with {type:"json"};

const zone = {timeZone:"Europe/London"};
const date = new Intl.DateTimeFormat("en-GB",{...zone,day:"numeric",month:"short",year:"numeric"});
const time = new Intl.DateTimeFormat("en-GB",{...zone,hour:"2-digit",minute:"2-digit",hourCycle:"h23"});
const year = new Intl.DateTimeFormat("en-GB",{...zone,year:"numeric"});
const question = "Have a question? Reply to this email.";
const reason = "You received this email because you joined the list at presspaper.ai.";
const slogan = "Stay Informed. Stay Ahead.";
const font = "font-family:Inter,Helvetica,Arial,sans-serif;";
const table = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

function escape(value) {
  return String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;")
    .replaceAll('"',"&quot;").replaceAll("'","&#39;").replace(/\r\n?|\n/g,"<br>");
}

function content(kind, row) {
  const created = new Date(row.created_at);
  const sent = ["Sent",date.format(created)+" at "+time.format(created)];
  const institution = [["Institution",row.institution],["Category",row.category]];
  switch (kind) {
    case "contact": return {
      subject:row.reference+": We Have Received Your Message",
      title:"We Have Received Your Message",
      intro:"Thank you for contacting Presspaper™. We will reply to this email address within ",
      duration:"1 to 2 working days",
      fields:[["Reference",row.reference],["Subject",row.subject],["Your Message",row.message],sent],
      last:"To add anything, reply to this email. Your reference number is already included."
    };
    case "updates": return {
      subject:"You are on the Early Access List",
      title:"You are on the Early Access List",
      intro:"Thank you for joining the early access list for Presspaper™. We will email you as soon as your early access is ready.",
      fields:[],
      last:question
    };
    case "account": return {
      subject:"Institution Account: Verification in Progress",
      title:"Verification in Progress",
      intro:"Thank you for choosing Presspaper™. We have received the details of your institution.",
      fields:[...institution,["Website",row.website],sent],
      last:"We will check your details and send an invite to this email address. If we need more details, we will email you."
    };
    case "brochure": return {
      subject:"Personalised Brochure Request",
      title:"Your Personalised Brochure",
      intro:"Thank you for requesting a Personalised Brochure. We will send your brochure to this email address within ",
      duration:"3 to 5 working days",
      fields:[...institution,sent],
      last:question
    };
    default: throw Error("Unknown form");
  }
}

function details(fields) {
  if (!fields.length) return "";
  const rows = fields.map(([key,value],i) => {
    const style = font+"vertical-align:top;padding:14px 0;font-size:15px;line-height:22px;"+
      (i ? "border-top:1px solid #e2e2e2;" : "");
    return `<tr>
      <td class="label" width="150" style="${style}color:#666;">${key}</td>
      <td class="value" style="${style}color:#0a0a0a;font-weight:${i ? 400 : 700};overflow-wrap:anywhere;word-break:break-word;">${escape(value)}</td>
    </tr>`;
  });
  return `<table ${table} style="margin:24px 0;border:1px solid #e2e2e2;border-radius:12px;table-layout:fixed;">
    <tr><td style="padding:5px 20px;"><table ${table} style="table-layout:fixed;">${rows.join("")}</table></td></tr></table>`;
}

export function receipt(kind,row,unsubscribe,now=new Date()) {
  const {subject,title,intro,duration,last,fields} = content(kind,row);
  const values = fields.filter(([,value]) => value);
  const greeting = kind === "updates" ? "" : "Hello "+row.name+",";
  const copyright = "© "+year.format(now)+" Presspaper. All Rights Reserved.";
  const text = ["Presspaper",title,greeting,intro+(duration ? duration+"." : ""),
    values.map(([key,value]) => key+": "+value).join("\n"),last,"Kind regards,\nPresspaper Support",
    unsubscribe && reason+"\nUnsubscribe: "+unsubscribe,slogan+"\n"+copyright,company.join("\n")].filter(Boolean).join("\n\n");
  const html = `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${subject}</title><style>
@media only screen and (max-width:640px) {
  .pad {padding-left:24px!important;padding-right:24px!important}
  .label,.value {display:block!important;width:auto!important}
  .label {padding-bottom:3px!important}
  .value {padding-top:0!important;border-top:0!important}
}
</style></head>
<body style="margin:0;padding:0;background:#efefef;">
<table ${table} bgcolor="#efefef"><tr><td align="center" style="padding:32px 16px;">
<!--[if mso]><table role="presentation" width="640" align="center"><tr><td><![endif]-->
<table ${table} align="center" style="max-width:640px;table-layout:fixed;">
  <tr><td class="pad" bgcolor="#0a0a0a" style="${font}padding:26px 44px;background:#0a0a0a;color:#fff;border-radius:16px 16px 0 0;font-size:23px;line-height:28px;letter-spacing:-1px;font-weight:700;">Presspaper</td></tr>
  <tr><td class="pad" bgcolor="#ffffff" style="${font}padding:40px 44px 44px;background:#fff;color:#333;border-radius:0 0 16px 16px;font-size:16px;line-height:26px;overflow-wrap:anywhere;">
    <h1 style="margin:0 0 24px;font-size:30px;line-height:37px;letter-spacing:-1.3px;color:#0a0a0a;font-weight:700;">${title}</h1>
    ${greeting ? '<p style="margin:0 0 16px;">'+escape(greeting)+'</p>' : ""}
    <p style="margin:0 0 16px;">${intro}${duration ? '<strong style="color:#0a0a0a;">'+duration+'</strong>.' : ""}</p>
    ${details(values)}
    <p style="margin:0 0 26px;">${last}</p>
    Kind regards,<br><strong style="font-weight:600;color:#0a0a0a;">Presspaper Support</strong>
  </td></tr>
  <tr><td align="center" style="${font}padding:24px 0 0;color:#666;font-size:13px;line-height:21px;">
    ${unsubscribe ? reason+'<br><a style="color:#555;text-decoration:underline;" href="'+escape(unsubscribe)+'">Unsubscribe</a><br><br>' : ""}
    ${slogan}<br>${copyright}<br><br>${company.join("<br>")}
  </td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table></body></html>`;
  return {subject,text,html};
}

export function staffNotification(kind,row) {
  if (kind === "contact") return {
    subject:row.reference+": "+(row.subject || "New contact message"),
    text:["Reference: "+row.reference,"From: "+row.name,"Email: "+row.email,"Form: "+row.origin,
      row.subject && "Subject: "+row.subject,"Sent: "+row.created_at,"\n"+row.message].filter(Boolean).join("\n")
  };
  if (kind === "updates") return {
    subject:"Early Access List", text:"Email: "+row.email+"\nSubmitted: "+row.created_at
  };
  return {
    subject:(kind === "account" ? "Account Request: " : "Brochure Request: ")+row.institution,
    text:["Institution Name: "+row.institution,"Category: "+row.category,
      ...(row.website ? ["Official Website: "+row.website] : []),
      "Your Name: "+row.name,"Official Email: "+row.email,"Submitted: "+row.created_at].join("\n")
  };
}
