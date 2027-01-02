import company from "@/data/company.json";
import { currentUKYear } from "@/lib/ukYear";

export function CompanyFooter() {
  return <div className="mp-copyright">
    © {currentUKYear()} Presspaper. All Rights Reserved.
    <div>{company[0]}<br />{company[1]}</div>
  </div>;
}
