import { BarChart3, Lock, Users } from "lucide-react";
import { AppShell } from "@/components/shells/AppShell";
import { usePageTitle } from "@/lib/usePageTitle";
import { PageHeader } from "./Panels";
import "./pro.css";

// Keep the existing reports available behind one switch.
export const proLocked = true;

export function ProLabel() {
  return <span className="pro-label">Pro</span>;
}

const groups = {
  "Analytics": {
    "Your Institution": [
      "Affected Group Awareness",
      "Notice Lead Time",
      "Document Read-Through"
    ],
    "Reach and Timing": [
      "Affected Population Coverage",
      "Optimal Publishing Window",
      "Advance Notice Rate",
      "Reach Velocity",
      "Release Half-Life"
    ],
    "Reading and Understanding": [
      "Read Depth",
      "Comprehension Score",
      "Readability Match",
      "Information Gap Analysis",
      "Headline Strength",
      "Correction Reach"
    ],
    "Impact and Comparison": [
      "Peer Benchmark Index",
      "Reader Action Pathways",
      "Enquiry Deflection",
      "Press Engagement",
      "Release Type Effectiveness"
    ]
  },
  "Audience": {
    "Your Institution": [
      "Affected Area Coverage",
      "Stakeholder Profile",
      "Repeat Readership"
    ],
    "Audience Profile": [
      "Regional Penetration",
      "Professional Composition",
      "Language Demand",
      "Urban and Rural Split",
      "Representativeness Index",
      "Age Cohort Behaviour",
      "Format Preference"
    ],
    "Audience Behaviour": [
      "Engagement Segments",
      "Retention Cohorts",
      "Attrition Risk",
      "Daily Attention Curve",
      "Incident Audience Surge",
      "Audience Overlap"
    ],
    "Forecast and Gaps": [
      "Emerging Interests",
      "Follower Growth Forecast",
      "Coverage Gap Analysis"
    ]
  }
} as const;

function LockedCard({ title, src }: { title: string; src: string }) {
  const wide = ["Affected Population Coverage","Reader Action Pathways","Professional Composition"].includes(title);
  return <article className="pp-card pro-card" data-wide={wide} data-map={title === "Regional Penetration"}>
    <h3>{title}<Lock size={17} role="img" aria-label="Locked, not available yet" /></h3>
    <div><img src={src} alt="" draggable={false} /></div>
  </article>;
}

export function LockedReport({ name }: { name: keyof typeof groups }) {
  usePageTitle(name);
  let index = 0;
  return <AppShell kind="institution" maxWidth={false}>
    <div className="pro-report">
      <PageHeader title={name} icon={name === "Analytics" ? BarChart3 : Users}
        actions={<span className="pro-status">Not Available Yet <ProLabel /></span>} />
      {Object.entries(groups[name]).map(([group, cards]) => <section key={group}>
        <h2>{group}</h2>
        <div className="pro-grid">{cards.map((title: string) => {
          const file = [name, String(++index).padStart(2,"0"), title].join("-").toLowerCase().replaceAll(" ", "-");
          return <LockedCard key={title} title={title} src={"/card-pictures/"+file+".png"} />;
        })}</div>
      </section>)}
    </div>
  </AppShell>;
}
