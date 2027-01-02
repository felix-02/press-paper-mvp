// Published text from the Website, Emails and Policies guide, pages 35, 36 and 39.
const settings = <a href="#cookie-settings">Cookie Settings</a>;
const companyNumber = "Company Number: 16927395";
const office = "Registered Office: 11 Meridian Plaza, Bute Terrace, Cardiff CF10 2FP";
const email = "Email: info@presspaper.ai";

function Table({head,rows}:{head:string[];rows:React.ReactNode[][]}) {
  return <div className="mp-table">
    <table>
      <thead><tr>{head.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead>
      <tbody>{rows.map((row,i)=><tr key={i}>{row.map((value,j)=><td key={j}>{value}</td>)}</tr>)}</tbody>
    </table>
  </div>;
}

export function PrivacyPolicy() {
  return <>
    <h3>1. Who We Are</h3>
    <p>Presspaper™ is run by Presspaper Limited (“we”, “us” or “our”), a company registered in England and Wales.</p>
    <ul><li>{companyNumber}</li><li>{office}</li><li>{email}</li></ul>
    <p>We decide how your personal data is used, so the law calls us the “controller”. We follow the UK General Data Protection Regulation and the Data Protection Act 2018.</p>
    <p>This policy covers our website, presspaper.ai, the forms on it, our emails, and how we contact institutions. We will update it before institutions start publishing and before we open accounts for readers.</p>
    <h3>2. What We Collect</h3>
    <h4>What You Give Us</h4>
    <ul>
      <li><strong>Get Updates:</strong> your email address, and the date and time you signed up.</li>
      <li><strong>Unsubscribe:</strong> your email address, and the date and time of your request.</li>
      <li><strong>Contact form:</strong> your full name, email address, subject and message.</li>
      <li><strong>Create an Institution Account:</strong> your name, your official email address, and your institution’s name, category and website.</li>
      <li><strong>Request Personalised Brochure:</strong> your name, your official email address, and your institution’s name and category.</li>
      <li><strong>Emails and calls:</strong> anything else you tell us when we talk to you or check your institution.</li>
      <li><strong>Log in:</strong> if we have given you an account, your email address, your password in a protected form that we cannot read, and what you do in your account, such as when you log in and out.</li>
    </ul>
    <h4>What We Collect Automatically</h4>
    <ul>
      <li><strong>Technical data:</strong> your IP address, browser, device and the pages you ask for. We record this to keep the website running and safe.</li>
      <li><strong>Visit count:</strong> how often each page is opened, from which website people came, and if they used a phone or a computer. We keep only totals, which do not show who you are.</li>
      <li><strong>Full analytics, only if you accept:</strong> the pages you visit, what you press, the website you came from, your browser and device, your approximate location (country and city), and a replay of your visit. We hide what you type.</li>
    </ul>
    <h4>What We Get from Public Sources</h4>
    <ul>
      <li><strong>Contacts at institutions:</strong> the name, job, work email address and work phone number of people who speak for an institution, such as its press office. We find these on the institution’s own website and in official registers.</li>
      <li><strong>Checks:</strong> we may compare the details an institution gives us with the same sources.</li>
    </ul>
    <p>We do not ask for your phone number on any form. Please do not send us sensitive information, such as details about health, religion or politics.</p>
    <h3>3. Why We Use It</h3>
    <p>The law says we need a reason, called a “lawful basis”, for each use.</p>
    <Table head={["What We Do","Our Lawful Basis"]} rows={[
      ["Send the updates you asked for","Your consent. You can unsubscribe at any time"],
      ["Reply to your message","Legitimate interests: answering people who write to us"],
      ["Keep a note that you have unsubscribed","Legitimate interests: respecting your choice"],
      ["Contact institutions about joining Presspaper™","Legitimate interests: telling institutions about our service"],
      ["Check that an institution is real and that you work for it","Legitimate interests: making sure nobody can pretend to be an institution"],
      ["Prepare and send your Personalised Brochure","Legitimate interests: answering your request"],
      ["Let you log in to your account","Legitimate interests: providing the service you asked for"],
      ["Count visits to our website",<>Legitimate interests: knowing which pages people use. You can turn this off in {settings}</>],
      ["See in detail how people use our website and improve it",<>Your consent. You can change your choice at any time in {settings}</>],
      ["Keep the website and accounts safe","Legitimate interests: preventing misuse and attacks"],
      ["Keep records the law asks for, and answer lawful requests from authorities","Legal obligation"]
    ]} />
    <p>When we rely on legitimate interests, we check that our use is fair to you. You can object at any time (see section 8).</p>
    <p>You do not have to give us your details. Without them, we cannot reply to you, send a brochure or check your institution.</p>
    <p>We do not make decisions about you by computer alone.</p>
    <h3>4. Who We Share It With</h3>
    <p>We never sell your personal data, and we never give it to others for their own marketing.</p>
    <p>Some companies handle data for us, and only on our instructions. They:</p>
    <ul>
      <li>host our website, store our database and run log in</li>
      <li>send our automatic emails and provide our mailbox</li>
      <li>provide our full analytics, only if you accept. You can change your choice in {settings}.</li>
    </ul>
    <p>We may also share data with our lawyers, accountants and insurers when we need their help. We will share it with courts, regulators or the police when the law requires it. If the business is ever sold or reorganised, the new owner may receive it, and this policy will still protect it.</p>
    <h3>5. Data Outside the UK</h3>
    <p>Our database is kept in the United Kingdom, and our analytics in Germany. Some of the companies in section 4 also handle data in the United States. People who build our website for us from India may also see some data when their work needs it.</p>
    <p>When data leaves the UK, we protect it in a way UK law accepts. This is either an official decision that the country or scheme gives enough protection, or a contract approved for this purpose. Email us if you would like to know more or see a copy.</p>
    <h3>6. How Long We Keep It</h3>
    <Table head={["What","How Long"]} rows={[
      ["Your email address for updates",<>Until you unsubscribe. We remove it within <strong>3 to 5 working days</strong>, and keep only a note not to email you again, for as long as we send updates</>],
      ["Messages you send us","Up to 24 months after our last reply"],
      ["Brochure requests","Up to 24 months after we send the brochure"],
      ["Contacts at institutions","Until you ask us to stop, or up to 24 months after we were last in touch"],
      ["Institution account requests that do not go ahead","12 months after our last contact"],
      ["Accounts","Until the account is closed, then up to 30 days"],
      ["Full analytics","30 days for replays and 1 year for the rest. If you turn it off, we delete what we have collected from you this way"],
      ["Visit count","We keep the totals. They hold no personal data"],
      ["Technical data","A few months at most"]
    ]} />
    <p>We keep data for longer only when the law requires it or to deal with a legal claim. After that, we delete it.</p>
    <h3>7. How We Protect It</h3>
    <p>Data is encrypted when it travels between you and us, and only people who need it can see it. No online service can promise perfect security. If something goes wrong and it puts you at risk, we will tell the regulator, and you too when the law requires it.</p>
    <p>This website is not meant for children under 13, and we do not knowingly collect their data. If you think a child has sent us their details, email us and we will delete them.</p>
    <h3>8. Your Rights</h3>
    <p>You can ask us to:</p>
    <ul>
      <li>give you a copy of your data</li><li>correct it</li><li>delete it</li><li>limit how we use it</li><li>move it to another service</li>
    </ul>
    <p><strong>You can also object to how we use your data, and you can stop our updates at any time.</strong> Press Unsubscribe in our early access email, or write to info@presspaper.ai. We will remove you from our list within <strong>3 to 5 working days</strong>. If you gave us consent, you can take it back at any time. To change your choice about cookies, press {settings} at the bottom of our website. If you work for an institution and ask us to stop contacting you about Presspaper™, we will always stop.</p>
    <p>Email info@presspaper.ai. It is normally free, and we will reply within one month. We may need to check who you are first. Some rights apply only in certain cases, and we will explain if so.</p>
    <h3>9. How to Complain</h3>
    <p>If you are unhappy with how we use your data, tell us at info@presspaper.ai or through our contact form. Please write “Data complaint” at the top if you can.</p>
    <p>We will confirm within 30 days that we have your complaint. We will look into it without undue delay, keep you informed and tell you the result.</p>
    <p>You can also complain to the regulator, the Information Commission (ICO), at ico.org.uk or on 0303 123 1113.</p>
    <h3>10. Other Websites</h3>
    <p>Our website links to other websites, such as our social media pages. They have their own policies, and we are not responsible for them.</p>
    <h3>11. Changes to This Policy</h3>
    <p>We may update this policy. The date at the top shows the latest version. If a change matters to you, we will tell you before it starts, by email if we have your address.</p>
  </>;
}

export function CookiePolicy() {
  return <>
    <h3>1. The Short Version</h3>
    <p>Our website, presspaper.ai, saves what it needs to work and to remember your choices. Full analytics run only if you accept them, and you can change your choice at any time in {settings}. We never use cookies for advertising or to follow you on other websites. Our emails do not record whether you open them or press a link.</p>
    <p>This policy covers our website. We will explain what is saved inside an account when we open accounts.</p>
    <h3>2. What Cookies Are</h3>
    <p>Cookies are small files that a website saves on your phone or computer. Websites can also save small notes in your browser, called “local storage” and “session storage”. The same rules cover all of them.</p>
    <h3>3. What We Save</h3>
    <p>We use local storage and session storage. If you just visit the website and do not make a choice, log in or change a setting, we save nothing.</p>
    <h4>Necessary Cookies</h4>
    <Table head={["What It Is","When It Is Saved","How Long It Stays"]} rows={[
      ["Keeps you logged in and makes log in safe","When you log in or set a new password","Until you log out or clear it"],
      ["Remembers light or dark mode","When you choose one","Until you clear it"],
      ["Remembers your choice about cookies","When you choose","6 months"]
    ]}/>
    <p>The first one is needed for log in. The others only remember your choices. UK law does not require us to ask for your consent for these. If you do not want them, you can clear them at any time, free of charge (see section 5).</p>
    <h4>Full Analytics, Only If You Accept</h4>
    <Table head={["What It Is","When It Is Saved","How Long It Stays"]} rows={[
      ["Recognises your browser, so that we can see how people use our website","When you press Accept","Up to 6 months, or until you turn it off"],
      ["Keeps the pages of one visit together","When you press Accept","Until you close the tab"]
    ]}/>
    <p>Full analytics show us the pages you visit, what you press and a replay of your visit. We hide what you type. We use this only to improve Presspaper™.</p>
    <p>PostHog provides the full analytics for us and acts only on our instructions. No company uses any of this for its own advertising.</p>
    <h4>Visit Count</h4>
    <p>We also count how often each page is opened, on which day, from which website people came, and if they used a phone or a computer. We keep only totals. This saves nothing on your device and does not show who you are. You can turn it off in {settings}.</p>
    <h3>4. Your Choice</h3>
    <p>When you first visit, you can press Accept, Necessary Only or Settings. If you press Necessary Only, or do not choose, full analytics stay off and the website works in the same way.</p>
    <p>You can change your choice at any time. Press {settings} at the bottom of our website. When you turn Full Analytics off, we also delete what it has collected from you. We ask again after 6 months, or if we want to save anything new that needs your consent.</p>
    <h3>5. How to Clear Them</h3>
    <p>You can clear or block cookies and local storage in your browser’s settings. If you block them completely, you may not be able to log in.</p>
    <h3>6. Contact Us</h3>
    <p>Presspaper™ is run by Presspaper Limited, a company registered in England and Wales.</p>
    <p>{companyNumber}<br />{office}<br />{email}</p>
    <p>Our <a href="#privacy">Privacy Policy</a> explains how we use personal data.</p>
  </>;
}
