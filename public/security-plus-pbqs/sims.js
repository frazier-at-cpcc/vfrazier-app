import { hardenShell, INSTALLERS, installerGoals, SPRAY, SIGNINS, signinGoals, NETFLOW, flowGoals, flowBytes } from './shells.js';
import { sel, txt, tog, cell, table, pick, topo } from '../pbq-engine/kit.js';

export const DOMAINS = { 1: 'General Security Concepts', 2: 'Threats, Vulnerabilities, and Attacks', 3: 'Security Architecture', 4: 'Security Operations', 5: 'Security Program Management and Oversight' };
export const WEIGHTS = { 1: 16, 2: 24, 3: 19, 4: 27, 5: 14 };

const PURPOSE = ['Preventive', 'Detective', 'Corrective'];
const CATEGORY = ['Technical', 'Administrative', 'Physical'];
const CHTYPES = ['Standard', 'Emergency', 'Normal', 'Rejected'];

const CIA = ['Availability', 'Confidentiality', 'Integrity'];
const TYPES = ['Compensating', 'Corrective', 'Detective', 'Deterring', 'Directive', 'Preventive'];
const ACTORS = ['Competitor', 'Crime syndicate', 'Hacktivist', 'Insider', 'State-sponsored group', 'Unskilled attacker'];
const MOTIVES = ['Curiosity', 'Espionage', 'Financial gain', 'Ideology', 'Intellectual property', 'Revenge'];
const WHO = ['Customer', 'Provider'];
// Worksheet with several answer columns: cols are [heading, options], rows are [prompt, answer, answer, ...].
const multi = (id, title, first, cols, rows) => ({ type: 'grid', id, title, head: [first, ...cols.map(c => c[0])], rows: rows.map(([q, ...a], i) => [q, ...a.map((x, k) => cell(`${id}${i + 1}${'abcd'[k]}`, cols[k][1], x))]) });

export const SIMS = [
/* ================= 1. General Security Concepts ================= */
{
  id: 'control-classification', d: 1, obj: '1.1', min: 6, title: 'Classify the safeguards at a credit union branch',
  brief: '<p>You are a new security analyst at Ridgeline Credit Union. The branch runs six safeguards. Classify each safeguard by purpose and by category.</p><p>Then answer the question about the phishing incident from last quarter.</p>',
  evidence: [{ tab: 'Safeguard list', html: table(['Safeguard', 'Owner'], [
    ['Next-generation firewall at the branch gateway', 'Network team'],
    ['Annual security awareness training for all staff', 'Human resources'],
    ['SIEM alert when one account fails sign-in five times', 'Security team'],
    ['Restore of the member database from backup after ransomware', 'Server team'],
    ['Nightly guard patrol of the parking lot', 'Facilities'],
    ['Annual internal audit of the access lists', 'Audit team']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Classification worksheet', head: ['Safeguard', 'Purpose', 'Category'], rows: [
      ['Next-generation firewall at the branch gateway', cell('p1', PURPOSE, 'Preventive'), cell('c1', CATEGORY, 'Technical')],
      ['Annual security awareness training for all staff', cell('p2', PURPOSE, 'Preventive'), cell('c2', CATEGORY, 'Administrative')],
      ['SIEM alert when one account fails sign-in five times', cell('p3', PURPOSE, 'Detective'), cell('c3', CATEGORY, 'Technical')],
      ['Restore of the member database from backup after ransomware', cell('p4', PURPOSE, 'Corrective'), cell('c4', CATEGORY, 'Technical')],
      ['Nightly guard patrol of the parking lot', cell('p5', PURPOSE, 'Preventive'), cell('c5', CATEGORY, 'Physical')],
      ['Annual internal audit of the access lists', cell('p6', PURPOSE, 'Detective'), cell('c6', CATEGORY, 'Administrative')]] },
    { type: 'form', id: 'f', title: 'Phishing incident review', fields: [
      sel('gap', 'Twelve staff clicked the same phishing link last quarter. Which pair describes the control that was missing', ['Detective and Physical', 'Corrective and Technical', 'Preventive and Administrative', 'Detective and Administrative'], 'Preventive and Administrative')] }],
  why: ['A preventive control stops an incident before it starts. Awareness training teaches staff to recognize the phishing link, so it is preventive and administrative.', 'Detective controls find an incident after it begins, and corrective controls return the system to service. Neither one trains a person to spot a fraudulent email.', 'The SIEM already alerted on the clicks, so detection existed. The gap was the human layer, which training covers.', 'Technical controls run on devices and software. A training class is a procedure people follow, which makes it administrative.']
},
{
  id: 'change-management', d: 1, obj: '1.2', min: 6, title: 'Route four changes through the change process',
  brief: '<p>You coordinate change requests at Ridgeline Credit Union. Classify each request as standard, emergency, normal, or rejected.</p><p>Then put the change process in order and decide how to recover the failed mail gateway update.</p>',
  evidence: [
    { tab: 'Change policy', html: table(['Term', 'Definition'], [
      ['Standard change', 'A change on the preapproved list. It follows a documented procedure and needs no CAB review.'],
      ['Emergency change', 'A change required to restore service or close a window of active exploitation. The CAB approves it after implementation.'],
      ['Normal change', 'Any other change. The CAB reviews and approves it before implementation.'],
      ['Rejected change', 'A request that lacks test results or a tested rollback plan. The CAB sends it back.'],
      ['Fail forward', 'Correcting a failed change with a further change instead of reversing it.']]) },
    { tab: 'Tonight', html: '<p>The mail gateway update failed halfway through. The message queue is corrupt. The only tested backup of the gateway is 30 days old, and restoring it would lose three weeks of mail. The vendor has released update 4.2.1, which fixes the fault described in your ticket.</p>' }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Change queue', head: ['Change request', 'Classification'], rows: [
      ['Replace a failed switch from the preapproved list', cell('k1', CHTYPES, 'Standard')],
      ['Patch a server tonight that attackers are exploiting now', cell('k2', CHTYPES, 'Emergency')],
      ['Add a new file server to the network next month', cell('k3', CHTYPES, 'Normal')],
      ['Update router firmware with no test results and no rollback plan', cell('k4', CHTYPES, 'Rejected')]] },
    { type: 'order', id: 'o', title: 'The change process, first step to last', items: [
      'Write the purpose, scope, and affected systems on the request form',
      'Test the change in the lab and record the risk assessment',
      'The change advisory board reviews the request and approves it',
      'Implement the change during the maintenance window',
      'Verify the service works and monitor for problems',
      'Hold the post-implementation review and close the request'] },
    { type: 'form', id: 'f', title: 'Mail gateway recovery', fields: [
      sel('fix', 'Which recovery follows the policy for a change that cannot be reversed safely', ['Restore the 30-day-old gateway backup and lose three weeks of mail', 'Fail forward with vendor update 4.2.1', 'Rebuild the gateway from scratch on new hardware', 'Leave the gateway half-updated and wait for the maintenance window'], 'Fail forward with vendor update 4.2.1')] }],
  why: ['A standard change sits on the preapproved list and follows its documented procedure with no CAB wait. An emergency change answers active exploitation and gets expedited approval.', 'A normal change needs CAB review before anyone touches the live network. A request with neither test results nor a tested rollback plan fails the bar and comes back.', 'Reversing the change restores a 30-day-old queue and destroys three weeks of mail, so the tested rollback is worse than the fault.', 'Fail forward means fixing a failed change with a further change. Vendor update 4.2.1 fixes the exact fault in the ticket.']
},
{
  id: 'cia-aaa', d: 1, obj: '1.1', min: 6, title: 'Connect six events to security principles',
  brief: '<p>Ridgeline Credit Union is preparing a control review. For each event, identify the principle that the event harmed and the type of control that the response represents.</p><p>Then label the four access statements.</p>',
  evidence: [{ tab: 'Control types', html: table(['Type', 'Purpose'], [['Compensating', 'Reduces a risk when the preferred control cannot be used'], ['Corrective', 'Repairs damage or returns a service to operation'], ['Detective', 'Identifies an event that is happening or has happened'], ['Deterring', 'Discourages a person from an attempt'], ['Directive', 'Orders people to behave in a specified way'], ['Preventive', 'Stops an event before it happens']]) }],
  tasks: [
    multi('g', 'Events and responses', 'Event and response', [['Principle harmed', CIA], ['Control type of the response', TYPES]], [
      ['An attacker changed deposit numbers in the payroll file. File integrity monitoring now sends an alert after each change.', 'Integrity', 'Detective'],
      ['A traffic flood took online banking offline. Staff moved the service to the second data center to bring it back.', 'Availability', 'Corrective'],
      ['Every employee could open the loan files. New permissions now admit loan officers only.', 'Confidentiality', 'Preventive'],
      ['An old teller machine sends member data in clear text and cannot be updated. An encrypted tunnel now carries its traffic.', 'Confidentiality', 'Compensating'],
      ['Visitors photographed account screens from the lobby. A sign now warns that cameras record the area.', 'Confidentiality', 'Deterring'],
      ['A laptop with the only copy of a report failed. A new policy orders staff to save reports on the file server.', 'Availability', 'Directive']]),
    pick('a', 'Access statements', ['Statement', 'Concept'], ['Accounting', 'Authentication', 'Authorization', 'Non-repudiation'], [
      ['The system checks a passkey before it opens a session', 'Authentication'],
      ['A teller can view a wire transfer but cannot approve it', 'Authorization'],
      ['A log records each command that an administrator runs', 'Accounting'],
      ['A digital signature prevents an officer from denying an approval', 'Non-repudiation']])],
  why: ['Confidentiality limits who can read data, integrity protects data from improper change, and availability keeps data and services usable.', 'File integrity monitoring reports a change after it happens, so it is detective. The new loan permissions stop the access, so they are preventive.', 'The teller machine cannot use the preferred control, which is an update. The encrypted tunnel is compensating because it reduces the same risk in another way.', 'A sign does not block a camera. It discourages the attempt, so it is deterring. A policy that orders a behavior is directive.', 'Authentication proves identity, authorization sets permitted actions, and accounting records actions. Non-repudiation ties an action to one person with proof.']
},
{
  id: 'certificate-faults', d: 1, obj: '1.3', min: 8, title: 'Find the certificate faults and renew the portal',
  brief: '<p>Browsers display warnings on several Ridgeline Credit Union sites. Today is March 10, 2027. Use the certificate report to identify the condition of each site.</p><p>Then put the renewal steps for the member portal in order.</p>',
  evidence: [{ tab: 'Certificate report', html: table(['Site visited', 'Name on certificate', 'Issuer', 'Expires', 'OCSP status'], [
    ['portal.ridgelinecu.example', 'portal.ridgelinecu.example', 'Public CA', 'March 8, 2027', 'Good'],
    ['loans.ridgelinecu.example', 'www.ridgelinecu.example', 'Public CA', 'August 2, 2027', 'Good'],
    ['careers.ridgelinecu.example', 'careers.ridgelinecu.example', 'careers.ridgelinecu.example', 'January 14, 2028', 'No responder listed'],
    ['pay.ridgelinecu.example', 'pay.ridgelinecu.example', 'Public CA', 'August 30, 2027', 'Revoked'],
    ['rates.ridgelinecu.example', '*.ridgelinecu.example', 'Public CA', 'July 21, 2027', 'Good']]) },
    { tab: 'Incident note', html: '<p>A contractor copied the private key of the pay site to a personal laptop. The certificate authority revoked the certificate the same day.</p>' }],
  tasks: [
    pick('g', 'Site conditions', ['Site', 'Condition'], ['Expired certificate', 'Name mismatch', 'No fault', 'Revoked certificate', 'Self-signed certificate'], [
      ['portal.ridgelinecu.example', 'Expired certificate'], ['loans.ridgelinecu.example', 'Name mismatch'], ['careers.ridgelinecu.example', 'Self-signed certificate'], ['pay.ridgelinecu.example', 'Revoked certificate'], ['rates.ridgelinecu.example', 'No fault']]),
    { type: 'order', id: 'o', title: 'Portal renewal, first step to last', items: ['Generate a new key pair on the portal server', 'Create a certificate signing request from the key pair', 'Send the request to the certificate authority', 'Receive the certificate after the authority validates control of the domain', 'Install the certificate and its intermediate chain on the server', 'Test the portal from an outside network'] },
    { type: 'form', id: 'f', title: 'Key handling', fields: [
      sel('secret', 'Which item must stay on the portal server', ['Certificate signing request', 'Intermediate certificate', 'Private key', 'Server certificate'], 'Private key'),
      sel('pay', 'What does the pay site need before it returns to service', ['A new certificate for a new key pair', 'A new certificate for the same key pair', 'A later expiration date on the same certificate'], 'A new certificate for a new key pair')] }],
  why: ['A browser compares the site name with the names on the certificate. The loans site presents a certificate for www, so the names do not match.', 'The careers certificate names itself as the issuer. No trusted root signed it, so browsers cannot build a chain of trust.', 'The wildcard name *.ridgelinecu.example covers one label to the left of the domain, so rates.ridgelinecu.example is valid.', 'The signing request contains the public key and the site name. The private key signs the request and never leaves the server.', 'The pay key is exposed. A new certificate for the same key pair would leave the contractor able to impersonate the site.']
},
{
  id: 'crypto-selection', d: 1, obj: '1.3', min: 7, title: 'Select cryptography for seven requirements',
  brief: '<p>You advise four departments at Ridgeline Credit Union. Match each requirement to the cryptographic solution that meets it. A solution can be used more than once.</p><p>Then select the encryption level and the key for each case.</p>',
  tasks: [
    pick('g', 'Requirements', ['Requirement', 'Solution'], ['AES-256', 'Argon2id with a unique salt', 'Digital signature', 'Ephemeral Diffie-Hellman key exchange', 'Key escrow', 'SHA-256 hash'], [
      ['Encrypt a 900 GB database export with one shared key', 'AES-256'],
      ['Store passwords so that two equal passwords produce different values', 'Argon2id with a unique salt'],
      ['Agree on a new session key with a browser across a public network', 'Ephemeral Diffie-Hellman key exchange'],
      ['Detect accidental damage to an archived file by comparing short values', 'SHA-256 hash'],
      ['Prove which officer approved a loan file', 'Digital signature'],
      ['Recover an encrypted laptop after an employee leaves with the passphrase', 'Key escrow'],
      ['Prove to a partner that a report came from Ridgeline and did not change', 'Digital signature']]),
    { type: 'form', id: 'f', title: 'Encryption levels and keys', fields: [
      sel('laptop', 'A stolen laptop must reveal nothing, including its operating system and temporary files. Which level fits', ['Database encryption', 'File encryption', 'Full disk encryption'], 'Full disk encryption'),
      sel('sheet', 'One spreadsheet on a shared drive must be readable by the auditor only. Which level fits', ['Volume encryption', 'Full disk encryption', 'File encryption'], 'File encryption'),
      sel('enc', 'Officer Adams encrypts a message to Officer Baker with asymmetric encryption. Which key encrypts it', ['Private key of Adams', 'Private key of Baker', 'Public key of Adams', 'Public key of Baker'], 'Public key of Baker'),
      sel('ver', 'Baker verifies the digital signature that Adams placed on the message. Which key verifies it', ['Private key of Adams', 'Private key of Baker', 'Public key of Adams', 'Public key of Baker'], 'Public key of Adams')] }],
  why: ['Symmetric encryption such as AES processes large amounts of data quickly. Asymmetric encryption is far slower, so it protects keys and signatures instead of bulk data.', 'Argon2id is slow by design, which limits password guessing. The unique salt gives equal passwords different stored values.', 'A plain hash detects accidental change, but an attacker who changes the file can also replace the hash. A digital signature proves the source as well as the content.', 'Key escrow stores a recovery key with a trusted party, so the organization can open the laptop without the employee.', 'The public key of the recipient encrypts, and only the matching private key decrypts. A signature works in the other direction: the private key of the sender signs, and the public key of the sender verifies.']
},
{
  id: 'installer-integrity', d: 1, obj: '1.3', min: 8, title: 'Stop an altered installer before deployment',
  brief: '<p>Ridgeline Credit Union will install three packages on 200 workstations tonight. The vendor published a signed list of SHA-256 values, and you have already verified the signature on that list.</p><p>Find the altered installer on deploy01, move it to quarantine, and replace it with a clean copy. Two mirrors hold copies, and a mirror can also be compromised.</p>',
  tasks: [
    { type: 'term', id: 't', title: 'Terminal: deploy01', note: 'Start with <code>ls</code> and <code>cat SHA256SUMS</code>. The commands <code>sha256sum</code>, <code>sha256sum -c</code>, <code>mv</code>, and <code>cp</code> are useful here. Enter <code>help</code> for the full list.', shell: INSTALLERS, goals: installerGoals,
      solution: ['sha256sum -c SHA256SUMS', 'mv vpn-client-9.1.pkg quarantine/', 'sha256sum mirror-east/vpn-client-9.1.pkg mirror-west/vpn-client-9.1.pkg', 'grep vpn-client SHA256SUMS', 'cp mirror-west/vpn-client-9.1.pkg .', 'sha256sum -c SHA256SUMS'] },
    { type: 'form', id: 'f', title: 'Findings', fields: [
      sel('mirror', 'Which mirror holds the clean installer', ['mirror-east', 'mirror-west', 'Both mirrors', 'Neither mirror'], 'mirror-west'),
      sel('sig', 'Why must the list of hash values carry a digital signature', ['The signature encrypts the installers', 'The signature proves that the vendor published the values', 'The signature shortens the hash values'], 'The signature proves that the vendor published the values')] }],
  why: ['The check reports FAILED for vpn-client-9.1.pkg because its SHA-256 value differs from the published value. One changed byte produces a different hash.', 'The altered file goes to quarantine instead of the trash because the security team needs it as evidence.', 'The copy on mirror-east has the same wrong hash as the altered file. The copy on mirror-west matches the published value.', 'A hash list without a signature proves little. An attacker who replaces the installer could publish a matching hash beside it.']
},
/* ================= 2. Threats, Vulnerabilities, and Attacks ================= */
{
  id: 'ai-risks', d: 2, obj: '2.6', min: 6, title: 'Name the AI risk behind each incident',
  brief: '<p>Ridgeline Credit Union runs a customer-service chatbot and pilots an AI quoting model. Seven incidents landed in the security queue this month. Name the AI risk behind each one. Two risk names in the list are not used.</p>',
  evidence: [{ tab: 'AI acceptable use', html: table(['Rule', 'Why'], [
    ['Never enter account numbers, Social Security numbers, or loan figures into a public AI tool', 'Public tools may store or learn from the text'],
    ['Use only approved AI tools with a signed data-processing agreement', 'Approval covers where vendor servers keep the data'],
    ['Report unexpected bot behavior to the security team the same day', 'Stranger behavior can mean the bot is being steered'],
    ['Check bot answers against published policies before sending them', 'Models can invent confident and wrong answers']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Incident review', head: ['Incident', 'AI risk'], rows: [
      ['A website visitor types an instruction, and the support bot obeys it and reads back another customer order', cell('r1', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Prompt injection')],
      ['A competitor slips doctored invoices into the documents used to retrain the quoting model', cell('r2', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Model poisoning')],
      ['The bot confidently quotes a refund policy the company never published', cell('r3', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Hallucination')],
      ['A visitor asks the bot to pretend it is an unrestricted assistant, and the content filter stops applying', cell('r4', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Jailbreaking')],
      ['Staff paste customer Social Security numbers into a public chatbot to draft replies', cell('r5', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Data loss')],
      ['The loan model rejects applicants from two ZIP codes at three times the rate of the rest', cell('r6', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Bias')],
      ['A loan officer pastes applicant income figures into a free AI assistant to draft an approval memo', cell('r7', ['Prompt injection', 'Model poisoning', 'Hallucination', 'Jailbreaking', 'Data loss', 'Bias', 'Privacy', 'Session hijacking'], 'Data loss')]] }],
  why: ['Prompt injection means text typed by a user is treated as an instruction. The visitor gave an order, and the bot obeyed it.', 'Model poisoning puts bad data into the training corpus, so the model learns a wrong lesson and repeats it later.', 'A hallucination is a confident answer the model invented. Only the published policy is real, which is why staff check before sending.', 'Jailbreaking wraps the request in a role-play frame so the content filter stops applying. The guardrails are still there and now do nothing.', 'Pasting nonpublic customer data into a public tool sends it outside the credit union. That is data loss whether or not the tool learns from it.']
},
{
  id: 'quishing-deepfake', d: 2, obj: '2.5', min: 7, title: 'Two messages arrive at the finance office',
  brief: '<p>A parking-fine email and a voicemail transcript land with Marcus in the finance office. The voicemail claims to come from the chief financial officer and demands a same-day wire transfer.</p><p>Flag every malicious line in the email, then answer the questions about the two messages.</p>',
  evidence: [
    { tab: 'Email', html: '<p>From: County Parking Services <span style="color:#b00020">violations@county-parking-notice.example</span></p><p>Subject: Final notice, unpaid parking fine</p><p>An unpaid fine was recorded on the vehicle registered to your company address.</p><p>The amount doubles to 60 dollars tonight at midnight, and a collection case opens Friday.</p><p>Scan the QR code on the notice now and pay through the secure page to stop the collection.</p><p>The page asks you to sign in with your work email and password to view the case file.</p><p>If you did not drive downtown this week, call this number during business hours.</p><p>County Parking Services, 4th Street, Suite 200.</p>' },
    { tab: 'Voicemail', html: '<p>Transcript: Marcus, this is Dana. I am between meetings and cannot talk. I need a vendor paid today. Wire 48,000 dollars to the account in my text message, and do not loop in the controller. I will send the paperwork next week. Do not call my office line.</p>' }],
  tasks: [
    { type: 'spot', id: 's', title: 'The email, line by line', parts: [
      { t: 'From: County Parking Services <violations@county-parking-notice.example>', bad: true },
      { t: 'Subject: Final notice, unpaid parking fine', plain: true },
      { t: 'An unpaid fine was recorded on the vehicle registered to your company address.', plain: true },
      { t: 'The amount doubles to 60 dollars tonight at midnight, and a collection case opens Friday.', bad: true },
      { t: 'Scan the QR code on the notice now and pay through the secure page to stop the collection.', bad: true },
      { t: 'The page asks you to sign in with your work email and password to view the case file.', bad: true },
      { t: 'If you did not drive downtown this week, call this number during business hours.', plain: true },
      { t: 'County Parking Services, 4th Street, Suite 200.', plain: true }] },
    { type: 'form', id: 'f', title: 'Classify and report', fields: [
      sel('tech', 'The email uses a QR code to lead the victim to a fake payment page. Which name fits', ['Quishing', 'Smishing', 'Spam', 'Tailgating'], 'Quishing'),
      sel('voice', 'The voicemail uses a synthetic copy of the CFO voice to push the transfer. Which name fits', ['Deepfake vishing', 'Hoax', 'Watering hole', 'Rogue access point'], 'Deepfake vishing'),
      sel('target', 'The scam imitates an executive to rush a wire transfer. Which target term fits', ['Whaling', 'Hacktivism', 'Insider threat', 'Script kiddie'], 'Whaling'),
      sel('act', 'How should Marcus handle the parking email', ['Use the Report Phishing button, then delete it', 'Reply and ask whether the fine is real', 'Forward it to a personal account to check later', 'Call the number and ask for a manager'], 'Use the Report Phishing button, then delete it'),
      sel('ind', 'The finance workstation also shows powershell.exe pulling a file with nothing written to disk, and event log entries are missing from last night. Which pair names those indicators', ['Fileless malware and log manipulation', 'Ransomware and DNS hijack', 'Worm and spam', 'Rootkit and credential stuffing'], 'Fileless malware and log manipulation')] }],
  why: ['The sender domain is not the county domain, the deadline pressure and the QR payment link push the click, and the sign-in page harvests work credentials.', 'Quishing is phishing delivered through a QR code. The victim scans and lands on the fake payment page.', 'A synthetic voice over the phone is deepfake vishing, and imitating an executive to obtain money is whaling. Both names apply to the voicemail, and the wire pressure is the pretext.', 'Replying or calling confirms the mailbox is live, and forwarding to a personal account spreads the lure. The report button gets the sample to the security team.', 'Fileless malware runs in memory through a signed tool such as powershell.exe, and deleting event log entries is log manipulation to hide the intrusion.']
},
{
  id: 'patch-priority', d: 2, obj: '2.1', min: 8, title: 'Rank five vulnerabilities by risk',
  brief: '<p>A weekly scan of Ridgeline Credit Union reports five vulnerabilities. Apply the remediation policy to the scan results and put the five repairs in order.</p><p>Then read the severity vector of the database flaw.</p>',
  evidence: [
    { tab: 'Scan results', html: table(['System', 'Reachable from', 'CVSS score', 'Exploitation reported'], [['Database server', 'Internal network', '9.8', 'No'], ['File server', 'Internal network', '7.8', 'Yes'], ['Print server', 'Internal network', '5.3', 'No'], ['Public web server', 'Internet', '7.5', 'No'], ['VPN gateway', 'Internet', '8.1', 'Yes']]) },
    { tab: 'Remediation policy', html: table(['Rule', 'Condition', 'Deadline'], [['1', 'Exploitation reported, and the system is reachable from the internet', '24 hours'], ['2', 'Exploitation reported on an internal system', '3 days'], ['3', 'No exploitation reported, CVSS 9.0 to 10.0', '7 days'], ['4', 'No exploitation reported, CVSS 7.0 to 8.9', '30 days'], ['5', 'All other findings', '90 days']]) },
    { tab: 'Database flaw', html: '<pre>CVSS:3.1/AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H</pre><p>AV is attack vector, AC is attack complexity, PR is privileges required, and UI is user interaction.</p>' }],
  tasks: [
    { type: 'order', id: 'o', title: 'Repairs, first to last', items: ['VPN gateway', 'File server', 'Database server', 'Public web server', 'Print server'] },
    { type: 'form', id: 'f', title: 'Read the vector and the policy', fields: [
      sel('av', 'From where can an attacker exploit the database flaw', ['A local session on the server', 'Across a network', 'Physical contact with the server'], 'Across a network'),
      sel('pr', 'What must the attacker have before the attack', ['A standard user account', 'An administrator account', 'No account'], 'No account'),
      sel('why', 'Which fact moves the file server ahead of the database server', ['A higher CVSS score', 'Exposure to the internet', 'Reported exploitation'], 'Reported exploitation'),
      sel('id', 'Which identifier names one specific vulnerability in one product', ['CVE', 'CVSS', 'CWE'], 'CVE')] }],
  why: ['The VPN gateway meets rule 1 because attackers already exploit the flaw and can reach the system from the internet.', 'A CVSS base score measures severity. It does not measure whether attackers use the flaw, so the policy also considers reported exploitation and exposure.', 'The file server has a lower score than the database server, but its flaw is under attack. Rule 2 gives it 3 days, and rule 3 gives the database server 7 days.', 'AV:N means the attack works across a network, and PR:N means it needs no account. CVE names one vulnerability, CWE names a category of weakness, and CVSS states severity.']
},
{
  id: 'threat-actors', d: 2, obj: '2.2', min: 6, title: 'Identify six threat actors and their motives',
  brief: '<p>The intelligence team at Ridgeline Credit Union summarized six incidents from the financial sector. Identify the most likely actor and motivation in each one.</p>',
  evidence: [{ tab: 'Actor profiles', html: table(['Actor', 'Typical resources and skill'], [['Competitor', 'Moderate funding, seeks a business advantage'], ['Crime syndicate', 'Strong funding, organized roles, seeks income'], ['Hacktivist', 'Varied skill, seeks attention for a cause'], ['Insider', 'Holds or held authorized access'], ['State-sponsored group', 'Extensive funding, custom tools, long operations'], ['Unskilled attacker', 'Depends on tools that other people wrote']]) }],
  tasks: [
    multi('g', 'Incident summaries', 'Incident', [['Actor', ACTORS], ['Motivation', MOTIVES]], [
      ['A group encrypts servers at forty lenders and rents its tools to partners for a share of each ransom', 'Crime syndicate', 'Financial gain'],
      ['An administrator who was dismissed on Friday uses a forgotten account to delete backups on Sunday', 'Insider', 'Revenge'],
      ['An intruder stays hidden for fourteen months, uses custom malware, and copies messages about sanctions policy', 'State-sponsored group', 'Espionage'],
      ['Visitors to a lender site find a protest message about its investments in place of the home page', 'Hacktivist', 'Ideology'],
      ['A student runs a downloaded attack script against a public site to see what happens', 'Unskilled attacker', 'Curiosity'],
      ['A rival lender pays for a copy of the source code of a loan pricing engine', 'Competitor', 'Intellectual property']]),
    { type: 'form', id: 'f', title: 'Actor attributes', fields: [
      sel('acc', 'An employee sends the member list to the wrong address by mistake. Which category fits', ['Hacktivist', 'Malicious insider', 'Unintentional insider'], 'Unintentional insider'),
      sel('att', 'Which attribute most clearly separates the fourteen-month intruder from the student', ['Internal or external position', 'Level of sophistication', 'Use of the internet'], 'Level of sophistication')] }],
  why: ['A ransom business with partners and shared income is organized crime. The motive is financial gain.', 'The dismissed administrator used access that the job once provided. That history makes the person an insider threat even after the dismissal.', 'Custom malware, patience, and an interest in government policy point to a state-sponsored group that gathers intelligence.', 'A protest message spreads a cause and earns no money, which fits a hacktivist. A downloaded script with no goal beyond curiosity fits an unskilled attacker.', 'Both the intruder and the student are external. Their skill and resources differ, so sophistication separates them. A mistake without intent is still an insider risk.']
},
{
  id: 'threat-vectors', d: 2, obj: '2.3', min: 6, title: 'Match entry paths to controls',
  brief: '<p>A security assessment at Ridgeline Credit Union found seven ways into the organization. Name the vector for each finding, then select the control that addresses that path most directly.</p><p>Each vector and each control is used once. One name in each list is not used.</p>',
  tasks: [
    multi('g', 'Assessment findings', 'Finding', [['Vector', ['Browser-based', 'External media', 'Human-based', 'Image-based', 'Operational technology', 'Remote access', 'Signal-based', 'Supply chain']], ['Control', ['Access vestibule', 'Badges with cryptographic authentication', 'Extension allow list', 'Full disk encryption', 'Link preview before a scanned page opens', 'Removable storage block', 'Test of each vendor update in isolation', 'VPN with multifactor authentication']]], [
      ['An employee plugs in a USB drive labeled Payroll that was found in the parking lot', 'External media', 'Removable storage block'],
      ['A sticker with a fraudulent QR code covers the code on a lobby poster', 'Image-based', 'Link preview before a scanned page opens'],
      ['A coupon add-on reads session tokens from every open tab', 'Browser-based', 'Extension allow list'],
      ['A person in a delivery uniform follows an employee through the server corridor door', 'Human-based', 'Access vestibule'],
      ['The accounting vendor distributes an update that contains malicious code', 'Supply chain', 'Test of each vendor update in isolation'],
      ['An attacker guesses a password on a Remote Desktop service that is open to the internet', 'Remote access', 'VPN with multifactor authentication'],
      ['A hidden reader near the door copies the radio signal of employee badges', 'Signal-based', 'Badges with cryptographic authentication']])],
  why: ['A removable storage block stops the drive from mounting, so the choice of one employee cannot start the attack.', 'A QR code hides its address from the reader. A preview shows the address before the page opens.', 'An extension allow list limits add-ons to those that the security team reviewed. An access vestibule admits one person at a time, which defeats following.', 'A signed update from a trusted vendor passes ordinary checks. A test in isolation shows its behavior before production systems receive it.', 'A VPN with multifactor authentication removes the service from the internet and makes a guessed password insufficient. Badges that answer a cryptographic challenge cannot be replayed from a copied signal.']
},
{
  id: 'code-review', d: 2, obj: '2.4', min: 8, title: 'Review code for four vulnerabilities',
  brief: '<p>A developer at Ridgeline Credit Union asks you to review eight lines from a loan application written in Python. Flag every line that contains a vulnerability.</p><p>Then name each flaw and select its repair.</p>',
  tasks: [
    { type: 'spot', id: 's', title: 'Lines from the loan application', parts: [
      { t: 'timeout = 30' },
      { t: 'DB_PASSWORD = "Winter2027!"', bad: true },
      { t: 'query = "SELECT * FROM loans WHERE id = " + request.args["id"]', bad: true },
      { t: 'cursor.execute("SELECT name FROM branches WHERE id = %s", (branch_id,))' },
      { t: 'if os.access(path, os.W_OK): open(path, "w").write(data)', bad: true },
      { t: 'name = html.escape(request.args["name"])' },
      { t: 'except Exception: return traceback.format_exc()', bad: true },
      { t: 'logger.info("Report %s created", report_id)' }] },
    multi('g', 'Flaws and repairs', 'Problem', [['Vulnerability', ['Buffer overflow', 'Hardcoded secret', 'SQL injection', 'Time-of-check to time-of-use', 'Unsafe exception handling']], ['Repair', ['Load the value from a secrets manager', 'Open the file once and handle a refusal', 'Pass the value as a query parameter', 'Return a general message and log the detail', 'Validate the length of the input']]], [
      ['A credential is stored in the source file', 'Hardcoded secret', 'Load the value from a secrets manager'],
      ['User input becomes part of a database command', 'SQL injection', 'Pass the value as a query parameter'],
      ['A file can change between the permission test and the write', 'Time-of-check to time-of-use', 'Open the file once and handle a refusal'],
      ['The browser receives internal paths and function names after an error', 'Unsafe exception handling', 'Return a general message and log the detail']])],
  why: ['Anyone who can read the repository can read a password in the source. A secrets manager supplies the value when the program runs and supports rotation.', 'The query on the loans table joins user input to the command text. The query on the branches table passes the value separately, so the database never treats it as a command.', 'An attacker can replace the file after the permission test and before the write. One open operation removes the gap.', 'A stack trace shows file paths, library names, and logic to an attacker. The detail belongs in the server log.', 'The html.escape line encodes input before display, which prevents script injection in a page.']
},
{
  id: 'sign-in-attack', d: 2, obj: '2.5', min: 9, title: 'Trace a sign-in attack through the log',
  brief: '<p>The help desk at Ridgeline Credit Union reports two unusual events: many failed sign-ins for one employee, and a complaint from another employee about a sign-in that nobody recognizes.</p><p>Use the sign-in log on siem01 to separate the attack from ordinary mistakes. Block the attacking address and reset the account that the attacker entered.</p>',
  tasks: [
    { type: 'term', id: 't', title: 'Terminal: siem01', note: 'Start with <code>cat README.txt</code>, which describes the fields of <code>auth.log</code>. Enter <code>fwctl</code> or <code>idctl</code> to see how each control works, and <code>help</code> for the full list.', shell: SIGNINS, goals: signinGoals,
      solution: ["awk '$4 == \"FAIL\" {print $2}' auth.log | sort | uniq -c", 'grep 10.20.4.32 auth.log | cut -d " " -f 3 | sort | uniq -c', 'grep 203.0.113.58 auth.log', 'grep 203.0.113.58 auth.log | cut -d " " -f 3 | sort -u | wc -l', 'fwctl block 203.0.113.58', 'idctl reset jpark'] },
    { type: 'form', id: 'f', title: 'Findings', fields: [
      txt('n', 'How many different accounts did the attacking address try. Enter digits only', SPRAY.tried),
      sel('type', 'Which attack does the pattern show', ['Brute force against one account', 'Password spraying', 'Session replay', 'User enumeration'], 'Password spraying'),
      sel('mfa', 'Which control stops an attacker who has guessed a correct password', ['A longer lockout period', 'A password expiration rule', 'Phishing-resistant multifactor authentication'], 'Phishing-resistant multifactor authentication')] }],
  why: ['The address with the most failures is 10.20.4.32. All of its failures belong to mlopez on an internal workstation, and a correct sign-in follows. That pattern fits a forgotten password.', 'The address 203.0.113.58 tried 24 accounts once each. Password spraying tests one common password on many accounts, so no account reaches the lockout limit.', 'One attempt from that address returned OK for jpark. That account needs a reset because the attacker knows its password.', 'A longer lockout does not affect one attempt per account, and expiration leaves the password usable until its end date. Multifactor authentication requires proof that the attacker does not have.']
},
{
  id: 'network-attacks', d: 2, obj: '2.5', min: 8, title: 'Diagnose five network attacks',
  brief: '<p>The network team at Ridgeline Credit Union collected five pieces of evidence in one week. Identify the attack that each one shows, then select the response that addresses it.</p>',
  evidence: [
    { tab: 'ARP table', html: '<p>Address table on workstation WS-204. The default gateway is 10.20.4.1.</p>' + table(['IP address', 'MAC address'], [['10.20.4.1', '00:53:00:7c:19:e2'], ['10.20.4.15', '00:53:00:21:04:8a'], ['10.20.4.77', '00:53:00:7c:19:e2'], ['10.20.4.90', '00:53:00:5f:33:b1']]) },
    { tab: 'DNS answers', html: '<p>Two servers answer a query for www.ridgelinecu.example.</p>' + table(['Server', 'Answer'], [['Authoritative server', '203.0.113.20'], ['Branch resolver', '198.51.100.200']]) },
    { tab: 'TLS record', html: '<p>The client and the server both support TLS 1.3. A device on the path altered the first messages.</p>' + table(['Stage', 'Version'], [['Offered by the client', 'TLS 1.3'], ['Received by the server', 'TLS 1.0'], ['Session created', 'TLS 1.0']]) },
    { tab: 'Traffic', html: table(['Measure', 'Normal day', 'Today'], [['Inbound traffic', '200 Mbps', '9,400 Mbps'], ['Source addresses', '3,100', '41,000'], ['Completed member sign-ins', '1,900 per hour', '12 per hour']]) },
    { tab: 'Wi-Fi survey', html: table(['Network name', 'Radio address', 'In inventory'], [['Ridgeline-Staff', '00:53:00:a1:10:01', 'Yes'], ['Ridgeline-Staff', '00:53:00:a1:10:02', 'Yes'], ['Ridgeline-Staff', '00:53:00:ee:77:40', 'No']]) }],
  tasks: [
    multi('g', 'Evidence review', 'Evidence', [['Attack', ['ARP spoofing for an on-path attack', 'Distributed denial of service', 'DNS cache poisoning', 'Protocol downgrade', 'Rogue access point', 'Session replay']], ['Response', ['Clear the resolver cache and enable DNSSEC validation', 'Disable TLS 1.0 and TLS 1.1 on the server', 'Enable dynamic ARP inspection on the switches', 'Locate the radio and remove it', 'Route inbound traffic through a scrubbing service', 'Shorten the lifetime of session tokens']]], [
      ['ARP table', 'ARP spoofing for an on-path attack', 'Enable dynamic ARP inspection on the switches'],
      ['DNS answers', 'DNS cache poisoning', 'Clear the resolver cache and enable DNSSEC validation'],
      ['TLS record', 'Protocol downgrade', 'Disable TLS 1.0 and TLS 1.1 on the server'],
      ['Traffic', 'Distributed denial of service', 'Route inbound traffic through a scrubbing service'],
      ['Wi-Fi survey', 'Rogue access point', 'Locate the radio and remove it']]),
    { type: 'form', id: 'f', title: 'Source of the ARP attack', fields: [txt('ip', 'Which IP address belongs to the device that impersonates the gateway', '10.20.4.77')] }],
  why: ['The gateway address and 10.20.4.77 share one MAC address. The device at 10.20.4.77 claims to be the gateway, so traffic from the workstation passes through it.', 'The branch resolver returns an address that differs from the authoritative answer. DNSSEC validation rejects a forged answer for a signed zone.', 'Both ends support TLS 1.3, but the session used TLS 1.0. A server that refuses old versions removes the weak choice.', 'Traffic from 41,000 sources prevents member sign-ins. A block on single addresses cannot keep pace, so a scrubbing service filters the traffic first.', 'The third radio uses the staff network name but is not in the inventory. Staff devices may join it and expose their traffic.']
},
{
  id: 'malware-triage', d: 2, obj: '2.5', min: 7, title: 'Classify six malware cases',
  brief: '<p>Endpoint alerts from six Ridgeline Credit Union computers are in your queue. Classify the malware in each case. Two names in the list are not used.</p><p>Then answer the questions about the response.</p>',
  tasks: [
    pick('g', 'Endpoint cases', ['Behavior', 'Malware type'], ['Adware', 'Fileless malware', 'Keylogger', 'Logic bomb', 'Ransomware', 'Rootkit', 'Trojan', 'Worm'], [
      ['A free PDF converter works as advertised and also opens a remote control session', 'Trojan'],
      ['A program copies itself to 60 computers through a file-sharing flaw, and no user opens anything', 'Worm'],
      ['A script deletes tables on the first day that the account of its author is disabled', 'Logic bomb'],
      ['A driver hides a process from the operating system, and only an offline scan reveals it', 'Rootkit'],
      ['PowerShell runs code from a registry value in memory, and no program file exists on the disk', 'Fileless malware'],
      ['A process records typed characters and uploads a text file each hour', 'Keylogger']]),
    { type: 'form', id: 'f', title: 'Response', fields: [
      sel('first', 'What is the first action for the computer that spreads copies of a program to other computers', ['Install the missing update', 'Isolate the computer from the network', 'Restore the computer from backup'], 'Isolate the computer from the network'),
      sel('mem', 'What evidence disappears if someone turns off the computer that runs code from the registry', ['Sign-in records on the domain controller', 'Registry values on the disk', 'Contents of memory'], 'Contents of memory'),
      sel('ioc', 'Which indicator finds identical copies of the PDF converter after a user renames the file', ['File hash', 'File name', 'Folder path'], 'File hash')] }],
  why: ['A Trojan hides a harmful function inside a program that a user wants. A worm spreads without user action.', 'A logic bomb waits for a condition. Here the condition is a disabled account, which points to a former employee.', 'A rootkit changes what the operating system reports, so tools on the same system cannot see it. An offline scan does not depend on that system.', 'Fileless malware uses trusted tools and memory. A shutdown erases memory, so capture memory before the computer loses power.', 'Isolation stops the spread. An update or a restore comes later, because other computers remain exposed in the meantime. A file hash depends on content, so a new name does not change it.']
},
{
  id: 'web-log-attacks', d: 2, obj: '2.5', min: 8, title: 'Read a web server log for application attacks',
  brief: '<p>The web server at Ridgeline Credit Union recorded six suspicious requests. Name the attack in each entry and select the repair in the application.</p>',
  evidence: [{ tab: 'Web log', html: '<pre>A  GET /statement?file=../../../../etc/passwd            200  1842 bytes\nB  GET /search?q=x%27%20OR%20%271%27=%271               403  0 bytes\nC  POST /transfer  Referer: https://prizes.example/win   200  session cookie valid\nD  GET /search?q=&lt;script&gt;send(document.cookie)&lt;/script&gt;  403  0 bytes\nE  POST /payment  id=77120  signature valid              200\n   POST /payment  id=77120  signature valid              200\n   POST /payment  id=77120  signature valid              200\nF  POST /login  user=aadams    401  "Wrong password"\n   POST /login  user=aadamz    401  "No such user"</pre><p>The code %27 represents a single quotation mark, and %20 represents a space.</p>' }],
  tasks: [
    multi('g', 'Log entries', 'Entry', [['Attack', ['Cross-site request forgery', 'Cross-site scripting', 'Directory traversal', 'Replay', 'SQL injection', 'User enumeration']], ['Repair', ['Accept each payment identifier once', 'Encode output before display', 'Limit file names to the statements folder', 'Pass input as a query parameter', 'Require an anti-forgery token', 'Return one message for every failed sign-in']]], [
      ['Entry A', 'Directory traversal', 'Limit file names to the statements folder'],
      ['Entry B', 'SQL injection', 'Pass input as a query parameter'],
      ['Entry C', 'Cross-site request forgery', 'Require an anti-forgery token'],
      ['Entry D', 'Cross-site scripting', 'Encode output before display'],
      ['Entry E', 'Replay', 'Accept each payment identifier once'],
      ['Entry F', 'User enumeration', 'Return one message for every failed sign-in']]),
    { type: 'form', id: 'f', title: 'Impact', fields: [
      sel('hit', 'Which entry shows that the server returned file contents to the attacker', ['Entry A', 'Entry B', 'Entry D'], 'Entry A'),
      sel('waf', 'Entries B and D returned status 403. What does that status show', ['The server completed the request', 'The server refused the request', 'The server was unavailable'], 'The server refused the request')] }],
  why: ['The sequence ../ moves up one folder. Entry A leaves the statements folder and returns 1,842 bytes of a system file, so that attack succeeded.', 'Entry B adds OR 1=1 logic to a database query. A query parameter keeps the input separate from the command.', 'Entry C arrives from another site and uses the session of a signed-in member. An anti-forgery token is a secret value that the other site cannot supply.', 'Entry D places a script in a page. Encoded output displays the script as text, so the browser does not run it.', 'Entry E repeats one valid signed request. The signature is correct each time, so the server must also reject an identifier that it has already processed.', 'The two messages in entry F reveal which accounts exist. One shared message removes that information.']
},
/* ================= 3. Security Architecture ================= */
{
  id: 'zerotrust-sse', d: 3, obj: '3.1, 3.2', min: 6, title: 'Match each statement to a principle or component',
  brief: '<p>Ridgeline Credit Union is adopting Zero Trust and moving web security to a Security Service Edge. Six statements came from the design workshop. Match each statement to one of the three Zero Trust principles or one of the three SSE components. Each name is used once.</p>',
  evidence: [{ tab: 'Reference', html: table(['Name', 'Definition'], [
    ['Verify explicitly', 'Authenticate and authorize every request, never trust a location by itself'],
    ['Use least privilege', 'Grant the minimum access the task needs, for the shortest time'],
    ['Assume breach', 'Plan for the foothold attackers will get, and limit what one host can reach'],
    ['Secure web gateway', 'Inspects outbound web traffic from any device, any location'],
    ['CASB', 'Applies policy to sanctioned and shadow software as a service'],
    ['Zero trust network access', 'Grants a session to one application instead of access to the network']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Design workshop', head: ['Statement', 'Match'], rows: [
      ['All outbound web traffic is inspected no matter where the laptop sits', cell('z1', ['Verify explicitly', 'Use least privilege', 'Assume breach', 'Secure web gateway', 'CASB', 'Zero trust network access'], 'Secure web gateway')],
      ['A contractor gets one sign-in session to the claims application and no route to anything else', cell('z2', ['Verify explicitly', 'Use least privilege', 'Assume breach', 'Secure web gateway', 'CASB', 'Zero trust network access'], 'Zero trust network access')],
      ['The team discovers three unsanctioned file-sharing services and puts policy on them', cell('z3', ['Verify explicitly', 'Use least privilege', 'Assume breach', 'Secure web gateway', 'CASB', 'Zero trust network access'], 'CASB')],
      ['A flat internal subnet lets one phished laptop reach every server', cell('z4', ['Verify explicitly', 'Use least privilege', 'Assume breach', 'Secure web gateway', 'CASB', 'Zero trust network access'], 'Assume breach')],
      ['A service account still reads every share after three role changes', cell('z5', ['Verify explicitly', 'Use least privilege', 'Assume breach', 'Secure web gateway', 'CASB', 'Zero trust network access'], 'Use least privilege')],
      ['A sign-in from a never-used device asks for a second factor', cell('z6', ['Verify explicitly', 'Use least privilege', 'Assume breach', 'Secure web gateway', 'CASB', 'Zero trust network access'], 'Verify explicitly')]] }],
  why: ['Every request gets checked under verify explicitly, and a first-time device is the classic trigger for a second factor.', 'Least privilege grants what the job needs and revokes what a role change leaves behind.', 'Assume breach means building for the foothold you will get. Segmentation is what keeps one laptop from reaching every server.', 'The secure web gateway inspects outbound web traffic from any location. A CASB governs sanctioned and shadow SaaS. Zero trust network access authorizes one application session with no network access.']
},
{
  id: 'data-resilience', d: 3, obj: '3.3, 3.4', min: 7, title: 'Data roles and the bad night at the backup server',
  brief: '<p>Ransomware encrypted the live servers and the backup server at Ridgeline Credit Union, yet the member data came back intact. Answer the questions about the roles, the recovery objectives, and the evidence in the schedule.</p>',
  evidence: [
    { tab: 'Backup schedule', html: table(['When', 'What runs'], [
      ['Nightly 01:00', 'Incremental since the last full'],
      ['Sunday 02:00', 'Full backup to disk'],
      ['First of the month', 'Vault copy written with object lock for 90 days'],
      ['Quarterly', 'One vault copy restored into the test network and checked']]) },
    { tab: 'Data roles', html: table(['Item', 'Ridgeline fact'], [
      ['Member database classification', 'Set by the VP of Operations'],
      ['Tagging and data quality', 'Handled by the reporting analyst for the VP'],
      ['Nightly warehouse copy', 'Run by the batch job team'],
      ['Analytics vendor', 'Processes member records under a contract']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Roles and objectives', head: ['Statement', 'Match'], rows: [
      ['Sets the classification level for the member database and approves access to it', cell('d1', ['Data owner', 'Data steward', 'Data operator', 'Subprocessor'], 'Data owner')],
      ['Handles the day-to-day tagging and quality of the member database for the person who sets access', cell('d2', ['Data owner', 'Data steward', 'Data operator', 'Subprocessor'], 'Data steward')],
      ['Runs the nightly job that copies the member database to the reporting warehouse', cell('d3', ['Data owner', 'Data steward', 'Data operator', 'Subprocessor'], 'Data operator')],
      ['The analytics vendor that processes member records under contract', cell('d4', ['Data owner', 'Data steward', 'Data operator', 'Subprocessor'], 'Subprocessor')],
      ['The claims system must be back in service within 4 hours of an outage', cell('t1', ['Recovery time objective', 'Recovery point objective', 'Restoration testing', 'Failover cluster'], 'Recovery time objective')],
      ['At most 15 minutes of transactions may be lost when the claims system fails', cell('t2', ['Recovery time objective', 'Recovery point objective', 'Restoration testing', 'Failover cluster'], 'Recovery point objective')],
      ['Every quarter one vault copy is restored into the test network and checked', cell('t3', ['Recovery time objective', 'Recovery point objective', 'Restoration testing', 'Failover cluster'], 'Restoration testing')]] },
    { type: 'form', id: 'f', title: 'Recovery review', fields: [
      sel('defense', 'The backup server fell to ransomware, yet the member data recovered intact. Which property of the vault copy made that possible', ['The object lock made the vault copy immutable', 'The vault copy sat on the same storage as the backup server', 'The vault copy used the same keys as the live data', 'The vault copy was the full backup from this Sunday'], 'The object lock made the vault copy immutable'),
      sel('audit', 'An audit finding says nobody verifies that backups work. Which change closes the finding', ['Restore a vault copy into the test network every quarter and check the contents', 'Double the count of nightly incrementals', 'Move the backup server to a larger virtual machine', 'Add a second copy of the backup server on the same network'], 'Restore a vault copy into the test network every quarter and check the contents')] }],
  why: ['The owner sets classification and approves access. The steward handles day-to-day quality and tagging. The operator runs the movement jobs, and the vendor processing records under contract is the subprocessor.', 'The recovery time objective says how fast service must return. The recovery point objective says how much data may be lost. They measure different things.', 'Object lock makes the vault copy immutable for 90 days, so the ransomware that reached the backup server could not alter the vault copy.', 'A backup nobody restores is not proven. The quarterly restore into the test network proves the set and closes the finding.']
},
{
  id: 'cloud-responsibility', d: 3, obj: '3.1', min: 8, title: 'Divide security duties with a cloud provider',
  brief: '<p>Ridgeline Credit Union uses three cloud services. Decide who performs each duty: the customer, which is Ridgeline, or the provider.</p><p>Then select the architecture concept that fits each requirement.</p>',
  evidence: [{ tab: 'Services', html: table(['Service', 'Model', 'What Ridgeline receives'], [['Virtual machines', 'Infrastructure as a service', 'A server on which Ridgeline installs and maintains the operating system'], ['Application platform', 'Platform as a service', 'A managed runtime on which Ridgeline deploys its own loan application'], ['Hosted email', 'Software as a service', 'A complete email application']]) }],
  tasks: [
    multi('g', 'Responsibility worksheet', 'Duty', [['Virtual machines', WHO], ['Application platform', WHO], ['Hosted email', WHO]], [
      ['Guard the data center building', 'Provider', 'Provider', 'Provider'],
      ['Patch the operating system that runs the workload', 'Customer', 'Provider', 'Provider'],
      ['Correct flaws in the application code', 'Customer', 'Customer', 'Provider'],
      ['Decide which employees may open the data', 'Customer', 'Customer', 'Customer']]),
    { type: 'form', id: 'f', title: 'Architecture concepts', fields: [
      sel('fn', 'Branch sensors start a one-second program each minute. The team wants no servers to maintain and pays only while the program runs', ['Community cloud', 'Serverless', 'Virtual machines'], 'Serverless'),
      sel('sov', 'The law requires member records to remain inside the country. Which consideration applies', ['Vendor diversity', 'Scalability', 'Data sovereignty'], 'Data sovereignty'),
      sel('gap', 'The vault controller must have no connection to any other network. Which design fits', ['Air-gapped network', 'Logical segmentation', 'Private cloud'], 'Air-gapped network'),
      sel('iac', 'Engineers want identical environments from files that the team reviews before each change. Which practice fits', ['Microservices', 'Manual configuration', 'Infrastructure as code'], 'Infrastructure as code')] }],
  why: ['The provider always protects the building and the hardware. The customer always decides who may use its data.', 'The customer installs the operating system on a virtual machine, so the customer patches it. A platform service includes a managed operating system.', 'Ridgeline wrote the loan application, so Ridgeline corrects its code on virtual machines and on the platform. The email provider maintains its own application.', 'Logical segmentation separates networks that share equipment. An air gap leaves no connection at all.', 'Infrastructure as code stores the design in files. Review and version control apply to each change, and each environment starts from the same definition.']
},
{
  id: 'zone-placement', d: 3, obj: '3.2', min: 9, title: 'Place systems in security zones',
  brief: '<p>Ridgeline Credit Union is dividing a flat network into zones. Use the design requirements to place each system and to decide which traffic the firewalls permit.</p>',
  evidence: [
    { tab: 'Zone diagram', html: topo('The internet connects to the edge firewall. The edge firewall connects to the screened subnet and to the core firewall. The core firewall connects to the server, management, guest, and building zones.', 660, 280, { i: [80, 50, 'Internet'], e: [250, 50, 'Edge firewall', '', 1], d: [450, 50, 'Screened subnet'], c: [250, 145, 'Core firewall', '', 1], s: [80, 240, 'Server zone'], m: [245, 240, 'Management zone'], g: [410, 240, 'Guest zone'], b: [575, 240, 'Building zone'] }, [['i', 'e'], ['e', 'd'], ['e', 'c'], ['c', 's'], ['c', 'm'], ['c', 'g'], ['c', 'b']]) },
    { tab: 'Requirements', html: '<ul><li>Systems that accept connections from the internet belong in the screened subnet.</li><li>The member database accepts connections from the public web server on TCP 1433 only.</li><li>Administrators reach device consoles from the management zone only.</li><li>Guests reach the internet and nothing else.</li><li>Building controllers communicate with the building management server only. They have no internet access.</li></ul>' }],
  tasks: [
    pick('g', 'System placement', ['System', 'Zone'], ['Building zone', 'Guest zone', 'Management zone', 'Screened subnet', 'Server zone'], [['Public web server', 'Screened subnet'], ['Member database', 'Server zone'], ['Inbound email gateway', 'Screened subnet'], ['Administrator jump host', 'Management zone'], ['Lobby tablets for visitors', 'Guest zone'], ['Heating and cooling controllers', 'Building zone']]),
    pick('r', 'Firewall decisions', ['Traffic', 'Decision'], ['Allow', 'Deny'], [['Internet to the public web server on TCP 443', 'Allow'], ['Internet to the member database on TCP 1433', 'Deny'], ['Public web server to the member database on TCP 1433', 'Allow'], ['Public web server to the member database on TCP 22', 'Deny'], ['Guest zone to the server zone on TCP 443', 'Deny'], ['Building controllers to the internet on TCP 443', 'Deny']]),
    { type: 'form', id: 'f', title: 'Failure modes', fields: [
      sel('ips', 'The intrusion prevention system stops working. Policy forbids traffic that no device has inspected. Which mode fits', ['Fail closed', 'Fail open'], 'Fail closed'),
      sel('door', 'The fire alarm sounds and the controller of the lobby door loses power. Which mode protects the people inside', ['Fail closed', 'Fail open'], 'Fail open')] }],
  why: ['The screened subnet holds the systems that the internet can reach. An attacker who enters the web server still faces the core firewall.', 'The database has no reason to accept a connection from the internet. The web server needs TCP 1433 and nothing more, so the rule denies TCP 22.', 'A management zone keeps device consoles away from ordinary users. The jump host is the single entry point for administrators.', 'Building controllers often lack updates. Separation limits the damage if an attacker compromises one.', 'Fail closed blocks traffic and protects data. Fail open unlocks the door, because the safety of people comes before the protection of property.']
},
{
  id: 'site-vpn', d: 3, obj: '3.2', min: 9, title: 'Repair a VPN tunnel between two offices',
  brief: '<p>The tunnel between headquarters and the Lakeside branch does not connect. The branch gateway is correct and follows the standard. Correct the headquarters gateway so that both ends agree.</p><p>Then select a remote access method for each need.</p>',
  evidence: [
    { tab: 'Branch gateway', html: table(['Setting', 'Value'], [['Own public address', '198.51.100.14'], ['Peer address', '203.0.113.9'], ['Local network', '10.30.0.0/16'], ['Remote network', '10.20.0.0/16'], ['Key exchange', 'IKEv2'], ['Encryption', 'AES-256-GCM'], ['Diffie-Hellman group', '20'], ['Authentication', 'Certificate']]) },
    { tab: 'Encryption standard', html: '<p>Tunnels use IKEv2, AES-256-GCM, Diffie-Hellman group 19 or higher, and certificates. The standard forbids 3DES, group 2, and shared passwords.</p>' }],
  tasks: [
    { type: 'form', id: 'f', title: 'Headquarters gateway', fields: [
      txt('peer', 'Peer address', '198.51.100.14', '198.51.100.41'),
      sel('local', 'Local network', ['10.20.0.0/16', '10.30.0.0/16'], '10.20.0.0/16', '10.30.0.0/16'),
      sel('remote', 'Remote network', ['10.20.0.0/16', '10.30.0.0/16'], '10.30.0.0/16', '10.20.0.0/16'),
      sel('ike', 'Key exchange', ['IKEv1', 'IKEv2'], 'IKEv2', 'IKEv1'),
      sel('enc', 'Encryption', ['3DES', 'AES-128-CBC', 'AES-256-GCM'], 'AES-256-GCM', '3DES'),
      sel('dh', 'Diffie-Hellman group', ['2', '14', '19', '20'], '20', '2'),
      sel('auth', 'Authentication', ['Certificate', 'Shared password'], 'Certificate', 'Shared password')] },
    pick('g', 'Remote access methods', ['Need', 'Method'], ['Out-of-band management', 'Remote access VPN', 'SFTP', 'Site-to-site VPN', 'Telnet', 'Zero Trust network access'], [
      ['An engineer must reach a switch console while the production network is down', 'Out-of-band management'],
      ['A contractor needs one application, with a device health check for each session', 'Zero Trust network access'],
      ['A vendor delivers encrypted files to a server each night over TCP 22', 'SFTP'],
      ['A laptop at a hotel needs an encrypted tunnel to several internal networks', 'Remote access VPN'],
      ['Every device in a new branch needs a permanent path to headquarters', 'Site-to-site VPN']])],
  why: ['The peer address must be the public address of the other gateway. Two digits were reversed in the headquarters setting.', 'Local and remote networks are mirror images. The local network of the branch is the remote network of headquarters.', 'Both gateways must propose the same key exchange, encryption, and Diffie-Hellman group. Group 19 meets the standard, but the tunnel fails because the branch uses group 20.', 'Out-of-band management uses a separate path, such as a cellular modem, so it works during a network failure.', 'Zero Trust network access grants one application. A remote access VPN connects the laptop to networks, which is more access than the contractor needs. Telnet sends data in clear text.']
},
{
  id: 'data-protection', d: 3, obj: '3.3', min: 7, title: 'Protect member data in each state',
  brief: '<p>Ridgeline Credit Union is writing a data protection plan. Select the method that meets each requirement, identify the state of the data, and classify four documents.</p>',
  evidence: [{ tab: 'Classification policy', html: table(['Label', 'Use for'], [['Public', 'Information that anyone may read'], ['Internal', 'Routine business information that is meant for employees'], ['Confidential', 'Business plans and contracts whose release would harm Ridgeline'], ['Restricted', 'Government identification numbers, account numbers, and health information']]) }],
  tasks: [
    pick('g', 'Protection methods', ['Requirement', 'Method'], ['Deidentification', 'Encryption', 'Geofencing', 'Hashing', 'Masking', 'Tokenization'], [
      ['A call center screen shows only the last four digits of an account number', 'Masking'],
      ['A random value replaces each card number, and a separate vault can return the original', 'Tokenization'],
      ['Researchers receive loan records without names or other personal identifiers', 'Deidentification'],
      ['A sign-in system stores a salted, one-way value for each password', 'Hashing'],
      ['A stolen backup tape must be unreadable without a key', 'Encryption'],
      ['A file opens only while the laptop is inside the country', 'Geofencing']]),
    pick('s', 'Data states', ['Data', 'State'], ['At rest', 'In transit', 'In use'], [['Statements in archive storage', 'At rest'], ['A wire file that crosses the VPN', 'In transit'], ['A decrypted record in the memory of the loan application', 'In use'], ['A backup tape in a vault', 'At rest']]),
    pick('c', 'Document labels', ['Document', 'Label'], ['Confidential', 'Internal', 'Public', 'Restricted'], [['Branch opening hours', 'Public'], ['Spreadsheet of member Social Security numbers', 'Restricted'], ['Employee telephone directory', 'Internal'], ['Unannounced merger plan', 'Confidential']])],
  why: ['Masking hides part of a value on the display. Tokenization replaces the stored value, so a stolen database contains no card numbers.', 'Encryption is reversible with a key. Hashing is one-way, so it suits passwords that the system compares and never needs to read.', 'Data in use is decrypted in memory. Disk encryption and VPN encryption do not protect it there.', 'The policy assigns labels by the harm that release would cause. Social Security numbers are government identification numbers, so they are Restricted.']
},
{
  id: 'recovery-metrics', d: 3, obj: '3.4', min: 9, title: 'Calculate recovery metrics and select a site',
  brief: '<p>The loan system at Ridgeline Credit Union failed four times last year. Calculate its reliability from the outage record.</p><p>Then select a backup schedule, recovery sites, and power equipment that meet the requirements.</p>',
  evidence: [
    { tab: 'Outage record', html: table(['Measure', 'Value'], [['Hours in the year', '8,760'], ['Number of failures', '4'], ['Total repair time', '12 hours'], ['Hours in operation', '8,748']]) },
    { tab: 'Definitions', html: table(['Metric', 'Calculation'], [['Mean time to repair (MTTR)', 'Total repair time divided by the number of failures'], ['Mean time between failures (MTBF)', 'Hours in operation divided by the number of failures'], ['Availability', 'Hours in operation divided by hours in the year']]) },
    { tab: 'Recovery sites', html: table(['Site', 'Condition', 'Ready in'], [['Hot', 'Running equipment and current data', 'Minutes'], ['Warm', 'Equipment is installed, and staff restore the data', 'Hours to one day'], ['Cold', 'Space and power only', 'Weeks']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Reliability of the loan system', fields: [
      txt('mttr', 'MTTR in hours. Enter a whole number', '3'),
      txt('mtbf', 'MTBF in hours. Enter a whole number without a comma', '2187', '', ['2,187']),
      txt('av', 'Availability as a percentage with two decimal places', '99.86', '', ['99.86%', '99.86 %']),
      sel('rpo', 'The recovery point objective is 4 hours. Which schedule meets it with the fewest backups', ['Every 1 hour', 'Every 4 hours', 'Every 6 hours', 'Every 24 hours'], 'Every 4 hours')] },
    pick('g', 'Recovery sites', ['System and recovery time objective', 'Least expensive site that meets it'], ['Cold site', 'Hot site', 'Warm site'], [['Card payments, 15 minutes', 'Hot site'], ['Loan documents, 24 hours', 'Warm site'], ['Training laboratory, 6 weeks', 'Cold site']]),
    pick('p', 'Power equipment', ['Need', 'Equipment'], ['Generator', 'Redundant power supply', 'Surge protector', 'Uninterruptible power supply'], [['Carry the servers through the 12 seconds before other power starts', 'Uninterruptible power supply'], ['Run the data center through a three-day outage', 'Generator'], ['Keep one server running after its internal power unit fails', 'Redundant power supply']])],
  why: ['MTTR is 12 hours divided by 4 failures, or 3 hours. MTBF is 8,748 hours divided by 4 failures, or 2,187 hours.', 'Availability is 8,748 divided by 8,760, or 99.86 percent.', 'The recovery point objective limits lost data. Backups every 6 hours could lose almost 6 hours of work, which exceeds 4 hours. A backup each hour meets the objective but creates more backups than necessary.', 'The recovery time objective limits downtime. A warm site can restore the loan documents within one day, so a hot site would cost more than the requirement supports.', 'Batteries in an uninterruptible power supply act at once but last minutes. A generator needs time to start and can run for days with fuel.']
},
/* ================= 4. Security Operations ================= */
{
  id: 'harden-server', d: 4, obj: '4.1', min: 8, title: 'Harden the edge server app02',
  brief: '<p>app02 is a small Ubuntu edge server at Ridgeline Credit Union, and it is due for hardening. The standard on the Evidence tab is what the server must look like when you finish. You are signed in as tech, which has sudo rights.</p><p>Use the terminal to close every gap. Type help to list the commands.</p>',
  evidence: [{ tab: 'Hardening standard', html: table(['Setting', 'Required value'], [
    ['sshd PermitRootLogin', 'no'],
    ['sshd PasswordAuthentication', 'no'],
    ['ufw default incoming policy', 'deny'],
    ['ufw allowed ports', '22/tcp and 443/tcp'],
    ['fail2ban', 'enabled and running'],
    ['/home/tech/.ssh/authorized_keys', '0600'],
    ['svc_legacy service account', 'locked'],
    ['telnet service', 'stopped and disabled']]) }],
  tasks: [{ type: 'term', id: 't', title: 'Terminal on app02', shell: hardenShell, note: 'Add sudo where a command needs root. The standard is on the Evidence tab. Check your work with cat, ss, ufw status verbose, and ls -l.',
    goals: [
      { label: 'sshd matches the standard: root login off and password authentication off', test: s => s.sshd.PermitRootLogin === 'no' && s.sshd.PasswordAuthentication === 'no' },
      { label: 'Firewall matches the standard: default deny incoming, enabled, and 22 and 443 allowed', test: s => s.ufw.defaultIncoming === 'deny' && s.ufw.enabled && s.ufw.allowed.has('22') && s.ufw.allowed.has('443') },
      { label: 'fail2ban runs and telnet is stopped', test: s => s.f2b.enabled && s.closed.has('telnet') },
      { label: 'authorized_keys is 0600 and svc_legacy is locked', test: s => s.files['/home/tech/.ssh/authorized_keys'] === 0o600 && s.disabled.has('svc_legacy') }],
    solution: ['cat /etc/ssh/sshd_config', 'ss -tlnp', "sed -i 's/^PermitRootLogin.*/PermitRootLogin no/' /etc/ssh/sshd_config", "sed -i 's/^PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config", 'ufw default deny incoming', 'ufw allow 22/tcp', 'ufw allow 443/tcp', 'ufw enable', 'systemctl disable --now telnet', 'systemctl enable --now fail2ban', 'chmod 600 /home/tech/.ssh/authorized_keys', 'usermod -L svc_legacy'] }],
  why: ['The starting output shows the gaps: root can sign in with a password, telnetd listens on 23, and the key file is world-readable at 0644.', 'Enabling ufw without a rule for 22 would cut your own SSH session. The shell refuses the command and tells you to add the rule allowing 22 first.', 'fail2ban blocks addresses that fail SSH sign-ins repeatedly, and telnet sends passwords in clear text, so it is stopped and disabled.', 'Mode 0600 on authorized_keys limits the file to its owner, while 0644 lets every local account read it, and locking svc_legacy closes a sign-in path nobody owns.']
},
{
  id: 'perimeter-mail', d: 4, obj: '4.1', min: 7, title: 'Open the right holes and close the wrong ones',
  brief: '<p>You write the firewall rules for the Ridgeline Credit Union perimeter and set the mail-authentication records for ridgelinecu.example. Complete the rule table, then choose the record that matches each job.</p>',
  evidence: [{ tab: 'Who sends mail', html: table(['Sender', 'Detail'], [
    ['Corporate mail server', 'Sends from 203.0.113.9'],
    ['Marketing campaigns', 'Sent only through Mailchimp, include:mailchimp.com'],
    ['Anyone else', 'Must fail the check']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Perimeter rule table', head: ['Rule the firewall needs', 'Action', 'Source', 'Destination', 'Port'], rows: [
      ['Customers reach the public loan calculator site', cell('a1', ['Allow', 'Deny'], 'Allow'), cell('s1', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Any'), cell('d1', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Web server'), cell('p1', ['Any', 'TCP 22', 'TCP 23', 'TCP 443', 'TCP 3389', 'UDP 53'], 'TCP 443')],
      ['Admins reach the jump host for SSH from admin workstations only', cell('a2', ['Allow', 'Deny'], 'Allow'), cell('s2', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Admin subnet'), cell('d2', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Jump host'), cell('p2', ['Any', 'TCP 22', 'TCP 23', 'TCP 443', 'TCP 3389', 'UDP 53'], 'TCP 22')],
      ['Block the cleartext remote terminal protocol', cell('a3', ['Allow', 'Deny'], 'Deny'), cell('s3', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Any'), cell('d3', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Any'), cell('p3', ['Any', 'TCP 22', 'TCP 23', 'TCP 443', 'TCP 3389', 'UDP 53'], 'TCP 23')],
      ['Block Remote Desktop from the internet', cell('a4', ['Allow', 'Deny'], 'Deny'), cell('s4', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Any'), cell('d4', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'Any'), cell('p4', ['Any', 'TCP 22', 'TCP 23', 'TCP 443', 'TCP 3389', 'UDP 53'], 'TCP 3389')],
      ['Staff workstations resolve names through the internal resolver', cell('a5', ['Allow', 'Deny'], 'Allow'), cell('s5', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'All internal users'), cell('d5', ['Any', 'All internal users', 'Admin subnet', 'Web server', 'Jump host', 'DNS server'], 'DNS server'), cell('p5', ['Any', 'TCP 22', 'TCP 23', 'TCP 443', 'TCP 3389', 'UDP 53'], 'UDP 53')]] },
    { type: 'form', id: 'f', title: 'Mail authentication for ridgelinecu.example', fields: [
      sel('spf', 'Which SPF record lets the corporate server and the campaign tool send and fails everyone else', ['v=spf1 ip4:203.0.113.9 include:mailchimp.com include:socialposter.com +all', 'v=spf1 ip4:203.0.113.9 +all', 'v=spf1 ip4:203.0.113.9 include:mailchimp.com -all', 'v=spf1 include:mailchimp.com'], 'v=spf1 ip4:203.0.113.9 include:mailchimp.com -all'),
      sel('dkim', 'Which record signs outbound messages so a receiving server can verify with the published public key that the message was not changed', ['DKIM selector signature on outbound messages', 'SPF hard-fail on inbound messages', 'MX record with priority 10', 'TLS certificate on the web server'], 'DKIM selector signature on outbound messages'),
      sel('dmarc', 'What DMARC policy tells receivers to bounce messages that fail both checks and send you the attempts', ['p=none with reports to postmaster', 'p=quarantine with reports to the marketing tool', 'p=reject with reports to dmarc-report@ridgelinecu.example', 'p=pass with no reports'], 'p=reject with reports to dmarc-report@ridgelinecu.example'),
      sel('bimi', 'Which record makes the verified company logo appear beside authenticated messages', ['BIMI logo record backed by a verified certificate', 'DMARC rua record', 'SPF redirect record', 'PTR record on the mail server'], 'BIMI logo record backed by a verified certificate')] }],
  why: ['The evidence names exactly two senders, so the SPF lists both and ends in -all. A third include or a +all turns the check off and lets impersonators through.', 'DKIM signs outbound messages with a selector key, and receivers verify the signature against the published public key.', 'p=reject bounces both-check failures, and the reporting address gives you the attempt log. p=none only watches.', 'BIMI displays the brand logo beside messages that pass authentication, and it needs DMARC in an enforcement policy plus a verified logo certificate.', 'Telnet and RDP are the two rules the perimeter must never allow from anywhere. Telnet carries credentials in clear text, and internet-facing RDP is a leading ransomware door.']
},
{
  id: 'incident-identity', d: 4, obj: '4.5, 4.7', min: 8, title: 'A ransomware night and four identity fixes',
  brief: '<p>At 02:14 the SIEM at Ridgeline Credit Union alerts on mass file renames on the file server FS02. Put the response steps in order. Then choose the identity control that answers each of the four problems in the after-action queue.</p>',
  evidence: [{ tab: 'IR policy definitions', html: table(['Term', 'The policy says'], [
    ['Scope', 'Confirm which hosts and data the indicators touch before acting on them'],
    ['Containment', 'Short-term measures that stop the spread, taken before eradication'],
    ['Eradication', 'Remove the attackers persistence so the intrusion does not return after recovery'],
    ['Negotiation', 'Runs through outside counsel so communications stay privileged'],
    ['Notification', 'The insurer contract and state rules carry notification duties'],
    ['Recovery', 'Restore from the immutable vault copy, never from a server the attackers reached'],
    ['Post-incident report', 'Goes to leadership within ten business days of closing']]) }],
  tasks: [
    { type: 'order', id: 'o', title: 'The response, first step to last', items: [
      'Confirm the scope from the indicators and the affected hosts',
      'Contain the affected hosts with short-term measures',
      'Engage outside counsel and the ransomware negotiator',
      'Notify the insurer, and the regulator where the rules require it',
      'Eradicate the attackers persistence from the environment',
      'Restore the systems from the immutable vault backup',
      'Deliver the post-incident report to leadership'] },
    { type: 'grid', id: 'g', title: 'After-action identity queue', head: ['Problem', 'Control'], rows: [
      ['Remote staff face password fatigue and reuse one password on personal sites', cell('i1', ['Passkeys', 'gMSA', 'Access review', 'Emergency access account', 'Compromised credential monitoring'], 'Passkeys')],
      ['Three service applications share one static password written into a runbook', cell('i2', ['Passkeys', 'gMSA', 'Access review', 'Emergency access account', 'Compromised credential monitoring'], 'gMSA')],
      ['A staff member who changed teams three times still holds access from all three jobs', cell('i3', ['Passkeys', 'gMSA', 'Access review', 'Emergency access account', 'Compromised credential monitoring'], 'Access review')],
      ['Two admins are locked out before an emergency change and need a logged break-glass path', cell('i4', ['Passkeys', 'gMSA', 'Access review', 'Emergency access account', 'Compromised credential monitoring'], 'Emergency access account')]] }],
  why: ['Scoping comes before action, because you cannot contain what you have not confirmed. Containment stops the spread, and eradication removes the persistence so the intrusion does not return.', 'Negotiation runs through outside counsel so the communications stay privileged, and the insurer contract plus the state rules carry the notification duties.', 'The immutable vault copy is the only restore point the ransomware cannot alter, which is why recovery comes after eradication and not before.', 'Passkeys remove the password that fatigue wears down. A gMSA rotates the shared service password automatically, an access review catches the grants that role changes leave behind, and a break-glass account opens under logging and approval.']
},
{
  id: 'mobile-access', d: 4, obj: '4.1', min: 8, title: 'Enforce the mobile device standard',
  brief: '<p>Ridgeline Credit Union is enrolling 80 phones in mobile device management. Correct the policy so that it matches the standard.</p><p>Then decide which network each device joins after network access control examines it.</p>',
  evidence: [
    { tab: 'Mobile standard', html: '<ul><li>Devices use full encryption and a passcode of at least 6 digits.</li><li>The screen locks after 5 minutes or less.</li><li>Phones with modified operating systems cannot enroll.</li><li>Users install applications from the managed store only.</li><li>Administrators can erase company data without erasing personal data.</li></ul>' },
    { tab: 'Access policy', html: table(['Device condition', 'Network'], [['Managed, with current protection', 'Staff'], ['Managed, with missing or disabled protection', 'Quarantine'], ['Not managed, belongs to a visitor or an employee', 'Guest'], ['Managed equipment that cannot run 802.1X', 'Equipment']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Mobile device policy', fields: [
      tog('crypt', 'Require full device encryption', false, true),
      tog('root', 'Allow phones with modified operating systems', true, false),
      tog('store', 'Allow applications from outside the managed store', true, false),
      sel('pin', 'Minimum passcode length', ['4 digits', '6 digits'], '6 digits', '4 digits'),
      sel('lock', 'Screen lock delay', ['5 minutes', '15 minutes', '30 minutes'], '5 minutes', '30 minutes'),
      sel('wipe', 'Action for a phone that an employee reports lost', ['Erase company data', 'Send a reminder', 'Take no action'], 'Erase company data', 'Take no action')] },
    pick('g', 'Network access decisions', ['Device', 'Network'], ['Equipment', 'Guest', 'Quarantine', 'Staff'], [['Managed laptop with current updates and active protection', 'Staff'], ['Managed laptop with its antivirus service turned off', 'Quarantine'], ['Phone of a visiting auditor', 'Guest'], ['Managed badge printer that cannot run 802.1X', 'Equipment'], ['Personal tablet of an employee, not enrolled', 'Guest']]),
    { type: 'form', id: 'h', title: 'Staff Wi-Fi', fields: [sel('eap', 'Which sign-in method gives each managed device its own credential and uses no password', ['Captive portal', 'EAP-TLS with device certificates', 'WPA3-Personal with a shared passphrase'], 'EAP-TLS with device certificates')] }],
  why: ['A modified operating system removes the protections on which the management software depends, so the standard blocks enrollment.', 'Selective erasure removes company data and leaves personal photos and messages in place.', 'Network access control examines the condition of a device as well as its identity. The laptop without antivirus belongs to Ridgeline, but it goes to quarantine until someone repairs it.', 'EAP-TLS uses a certificate on each device. An administrator can revoke one certificate, while a shared passphrase requires a change on every device.']
},
{
  id: 'asset-disposal', d: 4, obj: '4.2', min: 8, title: 'Retire equipment without exposing data',
  brief: '<p>Ridgeline Credit Union is retiring five storage devices. Apply the disposal policy to select the sanitization category and technique for each one.</p><p>Then put the retirement procedure in order.</p>',
  evidence: [
    { tab: 'Disposal policy', html: table(['Condition', 'Category'], [['Working device, Confidential data or lower, stays at Ridgeline', 'Clear'], ['Working device, Confidential data or lower, leaves Ridgeline', 'Purge'], ['Device with Restricted data, or any device that does not work', 'Destroy']]) },
    { tab: 'Techniques', html: table(['Technique', 'Use'], [['Overwrite', 'Clear a working magnetic disk'], ['Cryptographic erase', 'Purge a working drive that has always encrypted its data. It destroys the key.'], ['Degauss', 'Purge a working magnetic disk. It has no effect on flash storage.'], ['Shred', 'Destroy any device']]) },
    { tab: 'Procedure rules', html: '<ul><li>The asset owner approves retirement before any other step.</li><li>Staff copy the records that the retention schedule requires before they remove access.</li><li>Staff remove accounts and certificates before sanitization.</li><li>A second person verifies sanitization before the device leaves the room.</li><li>The inventory closes last.</li></ul>' }],
  tasks: [
    multi('g', 'Devices to retire', 'Device', [['Category', ['Clear', 'Destroy', 'Purge']], ['Technique', ['Cryptographic erase', 'Degauss', 'Overwrite', 'Shred']]], [
      ['Working magnetic disk, Internal data, moves to another Ridgeline department', 'Clear', 'Overwrite'],
      ['Working solid-state drive, always encrypted, Confidential data, returns to a leasing company', 'Purge', 'Cryptographic erase'],
      ['Failed solid-state drive, Confidential data', 'Destroy', 'Shred'],
      ['Working magnetic disk without encryption, Confidential data, goes to a recycling company', 'Purge', 'Degauss'],
      ['Working backup tape with member account numbers, Restricted data', 'Destroy', 'Shred']]),
    { type: 'order', id: 'o', title: 'Retirement procedure, first step to last', items: ['Obtain approval from the asset owner', 'Copy the records that the retention schedule requires', 'Remove the accounts and certificates of the device', 'Sanitize the storage', 'Verify the result and sign the sanitization record', 'Close the inventory entry and file the record'] }],
  why: ['Clear protects against ordinary recovery tools, so it suits a device that stays inside. Purge protects against laboratory recovery, so it suits a device that leaves.', 'Degaussing erases a magnetic disk and leaves a modern hard disk unusable. That result is acceptable because the recycling company needs only the materials.', 'A failed drive cannot run an erase command, and its flash chips still hold data. Shredding is the remaining choice.', 'The policy sends every Restricted device to destruction, even when the device works.', 'The record proves which device was sanitized, how, when, and by whom. An auditor compares it with the inventory.']
},
{
  id: 'scan-validation', d: 4, obj: '4.3', min: 8, title: 'Validate vulnerability findings',
  brief: '<p>A vulnerability scan at Ridgeline Credit Union produced five findings. Compare each finding with the evidence from the system. Decide whether it is real and which action follows.</p><p>Then put the vulnerability management cycle in order.</p>',
  evidence: [
    { tab: 'Scan findings', html: table(['Finding', 'System', 'Report'], [['F1', 'web01', 'OpenSSH version in the banner is vulnerable'], ['F2', 'db01', 'Database security update is missing'], ['F3', 'imaging01', 'Operating system is no longer supported'], ['F4', 'Cloud storage', 'Anonymous users can list and read files'], ['F5', 'web02', 'Server accepts TLS 1.0']]) },
    { tab: 'System evidence', html: table(['System', 'Evidence'], [['web01', 'The package record shows that the Linux vendor added the repair to the older version number'], ['db01', 'The installed build is older than the repaired build, and an update is available'], ['imaging01', 'The check scanner depends on this system until its replacement in July, and no update exists'], ['Cloud storage', 'A browser without a sign-in opened a test file. The files are for employees only.'], ['web02', 'A test client connected with TLS 1.0. The setting can be turned off.']]) }],
  tasks: [
    multi('g', 'Finding review', 'Finding', [['Result', ['Confirmed', 'False positive']], ['Action', ['Change the configuration', 'Close the finding with evidence', 'Install the update', 'Isolate the system and monitor it']]], [
      ['F1, web01', 'False positive', 'Close the finding with evidence'], ['F2, db01', 'Confirmed', 'Install the update'], ['F3, imaging01', 'Confirmed', 'Isolate the system and monitor it'], ['F4, cloud storage', 'Confirmed', 'Change the configuration'], ['F5, web02', 'Confirmed', 'Change the configuration']]),
    { type: 'order', id: 'o', title: 'Vulnerability management cycle, first step to last', items: ['Scan the systems in the asset inventory', 'Validate the findings', 'Rank the confirmed findings by risk', 'Repair the systems or apply a compensating control', 'Scan again to verify the repairs', 'Report the results to management'] },
    { type: 'form', id: 'f', title: 'Scanning and disclosure', fields: [
      sel('cred', 'A scan with credentials reports 212 findings on a server, and a scan without credentials reports 31. What explains the difference', ['The scan with credentials reads installed software and settings', 'The scan with credentials runs exploits against the server', 'The scan without credentials removes false positives'], 'The scan with credentials reads installed software and settings'),
      sel('vdp', 'An outside researcher wants to report a flaw. Which document states how to report it and what testing is permitted', ['Acceptable use policy', 'Responsible disclosure policy', 'Service-level agreement'], 'Responsible disclosure policy')] }],
  why: ['The scanner read the version number on web01 and assumed the flaw was present. The Linux vendor repaired the older version without changing that number, so F1 is a false positive.', 'The imaging01 finding is real, but no update exists. Isolation is a compensating control until the replacement arrives.', 'The storage service and the TLS setting need a configuration change, not an update.', 'Validation comes before ranking, so the team spends no time on false positives. A second scan proves that the repair worked.', 'A scan with credentials signs in and reads packages, registry values, and settings. A scan without credentials sees only what the network exposes.']
},
{
  id: 'siem-tuning', d: 4, obj: '4.4', min: 8, title: 'Tune a noisy detection rule',
  brief: '<p>A password spraying rule at Ridgeline Credit Union creates more than 500 alerts each day, and analysts have stopped reading them. Use the tuning report to correct the rule without losing the attack.</p><p>Then match each monitoring need to a protocol or method.</p>',
  evidence: [
    { tab: 'Tuning report', html: '<p>Security staff replayed one week of logs that contained one real attack. The attack reached 22 accounts from one address in 9 minutes. The results count alerts after removal of the scanner.</p>' + table(['Distinct accounts in 10 minutes', 'Alerts per day', 'Detected the attack'], [['5', '210', 'Yes'], ['10', '14', 'Yes'], ['20', '2', 'Yes'], ['30', '0', 'No']]) },
    { tab: 'Largest source', html: '<p>The approved vulnerability scanner at 10.20.9.5 creates 300 alerts each day between 01:00 and 03:00. It shares the network 10.20.9.0/24 with 40 servers.</p>' }],
  tasks: [
    { type: 'form', id: 'f', title: 'Password spraying rule', fields: [
      sel('ev', 'Event', ['Failed sign-in', 'File download', 'Successful sign-in'], 'Failed sign-in', 'Successful sign-in'),
      sel('grp', 'Count events that share the same', ['Account name', 'Source address', 'Time zone'], 'Source address', 'Account name'),
      sel('th', 'Distinct accounts in 10 minutes', ['5', '10', '20', '30'], '20', '5'),
      sel('ex', 'Exclusion', ['Address 10.20.9.5 from 01:00 to 03:00', 'Network 10.20.9.0/24 at all times', 'All internal addresses at all times', 'No exclusion'], 'Address 10.20.9.5 from 01:00 to 03:00', 'No exclusion')] },
    pick('g', 'Monitoring needs', ['Need', 'Protocol or method'], ['NetFlow', 'Port mirroring', 'SCAP', 'SMTP', 'SNMPv3', 'Syslog'], [
      ['Record which hosts communicated and how much data they sent, without the content', 'NetFlow'],
      ['Read processor load and interface errors from switches with encryption', 'SNMPv3'],
      ['Send event messages from Linux servers and firewalls to a central collector', 'Syslog'],
      ['Compare server settings with a published benchmark automatically', 'SCAP'],
      ['Copy every packet from a switch port to an intrusion detection sensor', 'Port mirroring']])],
  why: ['Password spraying creates a few failures on many accounts from one source. A count by account name never reaches the limit, so the rule counts accounts for each source address.', 'A threshold of 20 detects the attack on 22 accounts and creates 2 alerts each day. A threshold of 30 is quieter but misses the attack.', 'The exclusion covers one address during its scan window. An exclusion for the whole network would hide an attack from any of the 40 servers.', 'NetFlow is a summary of conversations. Port mirroring supplies full packets, which need far more storage.', 'SCAP uses standard formats for benchmarks and results, so different tools can perform the same check.']
},
{
  id: 'federated-access', d: 4, obj: '4.5', min: 8, title: 'Select sign-in protocols and access models',
  brief: '<p>Ridgeline Credit Union is replacing separate passwords with central identity services. Match each requirement to a protocol, then identify the access control model in each rule.</p><p>Finish with the authentication questions.</p>',
  tasks: [
    pick('p', 'Protocols', ['Requirement', 'Protocol'], ['LDAPS', 'OAuth 2.0', 'RADIUS', 'SAML'], [
      ['Employees open a partner benefits website after the Ridgeline identity provider sends a signed XML assertion', 'SAML'],
      ['A budget application reads account balances with a limited token and never receives the member password', 'OAuth 2.0'],
      ['An internal application looks up group membership in the directory over TCP 636', 'LDAPS'],
      ['Wireless access points send 802.1X sign-in requests to a central server', 'RADIUS']]),
    pick('m', 'Access control models', ['Rule', 'Model'], ['Discretionary', 'Just-in-time', 'Mandatory', 'Role-based', 'Rule-based', 'Time-based'], [
      ['Every teller receives the same permissions because of the job title', 'Role-based'],
      ['The owner of a folder decides which coworkers can open it', 'Discretionary'],
      ['A label on the file and a clearance on the user decide access, and the file owner cannot change either one', 'Mandatory'],
      ['An administrator receives elevated rights for one hour after approval', 'Just-in-time'],
      ['Vault accounts work from 08:00 to 18:00 only', 'Time-based'],
      ['A firewall applies the same list of conditions to every packet', 'Rule-based']]),
    { type: 'form', id: 'f', title: 'Authentication and account changes', fields: [
      sel('mfa', 'Which second factor refuses to work on a fraudulent copy of the sign-in page', ['Code from an authenticator application', 'Code in a text message', 'FIDO2 security key'], 'FIDO2 security key'),
      sel('proof', 'A new remote employee must prove identity before receiving an account. Which process applies', ['Access review', 'Federation', 'Identity proofing'], 'Identity proofing'),
      sel('leave', 'An employee resigns, and the last day is today. Which action comes first when the shift ends', ['Delete the mailbox', 'Disable the account and end its sessions', 'Wait for the next access review'], 'Disable the account and end its sessions')] }],
  why: ['SAML carries a signed statement about a user to a website of another organization. OAuth 2.0 gives an application limited authority without a password.', 'LDAPS protects directory queries with TLS on TCP 636. RADIUS centralizes sign-ins for network equipment.', 'Role-based access follows the job. Mandatory access follows labels that only the security authority controls. Discretionary access follows the choice of the owner.', 'Just-in-time access expires by itself, so an administrator account holds no standing privilege for an attacker to steal.', 'A FIDO2 key ties its response to the real site address. A person can type a code from a text message or an application into a false page.', 'Disabling the account stops access and keeps the data for review. Deletion can destroy records that Ridgeline must retain.']
},
{
  id: 'response-automation', d: 4, obj: '4.6', min: 8, title: 'Design guardrails for automated response',
  brief: '<p>Ridgeline Credit Union is automating its response to reported phishing. Put the playbook steps in order, then apply the guardrail policy to six proposed actions.</p>',
  evidence: [
    { tab: 'Playbook rules', html: '<ul><li>Every report receives a ticket before other work begins.</li><li>The playbook gathers indicators before it checks them.</li><li>A change to more than 10 mailboxes needs analyst approval after the check.</li><li>The ticket closes after the playbook verifies the change.</li></ul><p>The message in this case reached 40 mailboxes.</p>' },
    { tab: 'Guardrail policy', html: table(['Decision', 'Condition'], [['Run automatically', 'The action is reversible and affects 10 or fewer users or devices'], ['Require approval', 'The action affects a critical server or more than 10 users or devices'], ['Prohibit', 'The action deletes backups or logs, or gives an AI agent administrator rights']]) }],
  tasks: [
    { type: 'order', id: 'o', title: 'Phishing playbook, first step to last', items: ['Open a ticket for the reported message', 'Extract the links, sender, and attachment hash', 'Compare the indicators with threat intelligence', 'Request approval from an analyst', 'Remove the message from all 40 mailboxes', 'Verify the removal and close the ticket'] },
    pick('g', 'Proposed actions', ['Action', 'Decision'], ['Prohibit', 'Require approval', 'Run automatically'], [
      ['Isolate one workstation that shows ransomware behavior', 'Run automatically'],
      ['End the active sessions of one user after impossible travel', 'Run automatically'],
      ['Turn off a domain controller that sends unusual traffic', 'Require approval'],
      ['Block an address range that 300 employees use to reach a partner', 'Require approval'],
      ['Let an AI agent delete old backups to recover storage', 'Prohibit'],
      ['Give the help desk chatbot administrator rights so that it can reset any account', 'Prohibit']]),
    { type: 'form', id: 'f', title: 'Automation settings', fields: [
      sel('ci', 'A build includes a library with a critical vulnerability. Which pipeline setting keeps it out of production', ['Scan the application once each year', 'Record the finding and continue', 'Fail the build after a critical finding'], 'Fail the build after a critical finding'),
      sel('state', 'An engineer enabled Telnet on a server by hand. Which automation use case detects the change and restores the approved setting', ['Desired state management', 'Ticket management', 'User provisioning'], 'Desired state management'),
      sel('svc', 'Which account runs the playbook', ['Personal account of the senior analyst', 'Service account with only the required permissions', 'Shared domain administrator account'], 'Service account with only the required permissions')] }],
  why: ['The approval comes after the intelligence check so that the analyst can judge evidence. The removal follows the approval because it affects 40 mailboxes.', 'Isolation of one workstation is reversible and limited, and speed matters against ransomware. A domain controller serves everyone, so a person decides.', 'The policy prohibits deletion of backups and administrator rights for AI agents. An error or a manipulated instruction could cause damage that nobody can reverse.', 'A pipeline that stops after a critical finding prevents the release. A recorded finding alone changes nothing.', 'Desired state management compares each system with its definition and corrects differences. A limited service account reduces the damage if an attacker steals its credential.']
},
{
  id: 'evidence-handling', d: 4, obj: '4.7, 4.8', min: 9, title: 'Collect evidence and review the custody log',
  brief: '<p>A payroll workstation at Ridgeline Credit Union is part of a fraud investigation. The computer is running. Put the collection steps in order from the most volatile evidence to the least volatile.</p><p>Then flag every custody log entry that weakens the evidence.</p>',
  evidence: [{ tab: 'Collection policy', html: '<ul><li>Two people witness each transfer, and each person signs the log.</li><li>Evidence stays in the locked cabinet when nobody is working on it.</li><li>Analysts connect an original drive through a write blocker.</li><li>Analysts work on a copy and leave the original unchanged.</li><li>Hash values from the original and the copy must match.</li></ul>' }],
  tasks: [
    { type: 'order', id: 'o', title: 'Collection, most volatile to least volatile', items: ['Processor registers and cache', 'Contents of memory, including running processes', 'Temporary files on the running system', 'Bit-level copy of the disk', 'Sign-in logs on the central log server', 'Monthly backups in the archive'] },
    { type: 'spot', id: 's', title: 'Chain of custody log', parts: [
      { t: 'March 3, 09:10. Lopez removed the drive. Chen witnessed. Both signed.' },
      { t: 'March 3, 09:40. Lopez connected the drive through a write blocker and made a bit-level copy.' },
      { t: 'March 3, 11:15. SHA-256 values of the original and the copy matched.' },
      { t: 'March 3, 17:30. Lopez left the original drive on a desk in the open office until morning.', bad: true },
      { t: 'March 4, 08:20. Chen connected the original drive to a laptop without a write blocker to look at one file.', bad: true },
      { t: 'March 4, 10:05. An unnamed employee carried the drive to the legal department.', bad: true }] },
    { type: 'form', id: 'f', title: 'Investigation terms', fields: [
      sel('hold', 'The legal department orders staff to stop the automatic deletion of payroll email. What is this order', ['Root cause analysis', 'Right to audit', 'Legal hold'], 'Legal hold'),
      sel('copy', 'Why does the analyst make a bit-level copy instead of copying the visible files', ['It includes deleted files and unused space', 'It needs less storage', 'It repairs damaged files'], 'It includes deleted files and unused space'),
      sel('who', 'The investigation may lead to the dismissal of an employee. Which stakeholder joins the technical team and the legal department', ['Facilities', 'Human resources', 'Marketing'], 'Human resources')] }],
  why: ['Registers and memory change each moment and disappear when power stops. Disk data remains, and logs on another server do not depend on this computer.', 'The custody log must show who held the evidence at every moment. A night on an open desk leaves hours in which anyone could change the drive.', 'A connection without a write blocker can change dates and files on the original. The earlier hash value then no longer matches.', 'The log must name each person who receives the evidence. An unnamed carrier breaks the chain.', 'A bit-level copy preserves deleted files and hidden data. A copy of the visible files leaves them behind.']
},
{
  id: 'flow-investigation', d: 4, obj: '4.8', min: 10, title: 'Find a data theft in network flow records',
  brief: '<p>A partner reports that Ridgeline Credit Union files are for sale. Use the flow records on flow01 to find the workstation that sent the data overnight.</p><p>Save the evidence, isolate the workstation, and block the destination. One large transfer in the log is approved.</p>',
  tasks: [
    { type: 'term', id: 't', title: 'Terminal: flow01', note: 'Start with <code>cat README.txt</code> and <code>cat approved.txt</code>. Save output with <code>&gt;</code>. Enter <code>fwctl</code> or <code>edrctl</code> to see how each control works, and <code>help</code> for the full list.', shell: NETFLOW, goals: flowGoals,
      solution: ['cat approved.txt', "awk '{n[$2] += $5} END {for (k in n) print n[k], k}' flows.log | sort -rn | head -3", 'grep 10.20.6.41 flows.log | cut -d " " -f 3 | sort | uniq -c', 'grep 203.0.113.140 flows.log > evidence.txt', "awk '{t += $5} END {print t}' evidence.txt", 'edrctl isolate 10.20.6.41', 'fwctl block 203.0.113.140'] },
    { type: 'form', id: 'f', title: 'Findings', fields: [
      txt('bytes', 'How many bytes did the workstation send to the suspicious destination. Enter digits only', flowBytes),
      sel('limit', 'What can flow records not show', ['The amount of data', 'The content of the files', 'The destination address', 'The time of each transfer'], 'The content of the files'),
      sel('next', 'Which source shows the program that opened the connections', ['Vulnerability scan of the web server', 'Surveillance video from the lobby', 'Endpoint detection records from the workstation'], 'Endpoint detection records from the workstation')] }],
  why: ['The backup server at 10.20.8.5 sent the most data, but approved.txt lists that transfer. Volume alone does not prove theft.', 'The workstation 10.20.6.41 sent about 920 MB to 203.0.113.140 in 18 transfers between 02:10 and 03:18. No other workstation contacted that address.', 'The evidence file comes first because later work can change or rotate the logs. The team should also record its hash value.', 'Isolation stops the workstation, and the block protects other hosts from the same destination.', 'A flow record is metadata: addresses, port, time, and size. Endpoint records connect the traffic to a program and a user.']
},
/* ================= 5. Security Program Management and Oversight ================= */
{
  id: 'risk-quant', d: 5, obj: '5.2', min: 8, title: 'Price the file-server risk',
  brief: '<p>The risk register at Ridgeline Credit Union carries one open item: the claims-processing file server. Use the numbers on the Evidence tab to answer the three questions, then choose the response that fits each statement.</p>',
  evidence: [{ tab: 'Risk register item CR-07', html: table(['Field', 'Value'], [
    ['Asset', 'Claims-processing file server FS02'],
    ['Asset value', '$250,000'],
    ['Exposure factor', '40 percent'],
    ['Annualized rate of occurrence', '0.4 times per year'],
    ['Proposed control', 'Patch and hardening contract, $15,000 per year, removes the exposure'],
    ['Insurance option', 'Premium of $20,000 per year covers this asset']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Quantitative risk', fields: [
      txt('sle', 'Single loss expectation in dollars. Enter whole dollars, no commas or currency symbol', '100000'),
      txt('ale', 'Annual loss expectation in dollars. Enter whole dollars, no commas or currency symbol', '40000'),
      txt('save', 'Dollars saved per year once the proposed control runs. Enter whole dollars, no commas or currency symbol', '25000')] },
    { type: 'grid', id: 'g', title: 'Choose the response', head: ['Statement', 'Response'], rows: [
      ['The claims server is missing a patch and attackers are exploiting it in the wild now', cell('m1', ['Mitigate', 'Accept', 'Transfer', 'Avoid'], 'Mitigate')],
      ['The $20,000 premium moves the file-server loss to the insurer', cell('m2', ['Mitigate', 'Accept', 'Transfer', 'Avoid'], 'Transfer')],
      ['A 1-in-50-year flood in a landlocked town costs more to control than the expected loss', cell('m3', ['Mitigate', 'Accept', 'Transfer', 'Avoid'], 'Accept')],
      ['Retiring the legacy claims system removes the exposure entirely', cell('m4', ['Mitigate', 'Accept', 'Transfer', 'Avoid'], 'Avoid')]] }],
  why: ['The single loss expectation is asset value times exposure factor: 250,000 times 0.40 is 100,000.', 'The annual loss expectation is the single loss expectation times the annualized rate of occurrence: 100,000 times 0.4 is 40,000.', 'The control removes the exposure for 15,000 a year, so the saving is the 40,000 expectation minus the 15,000 cost, which is 25,000. A control that cost more than the expectation would fail this test.', 'Mitigate reduces an active exposure, transfer moves the loss to the insurer, accept is defensible when control cost exceeds the expected loss, and retiring the system avoids the exposure altogether.']
},
{
  id: 'governance-documents', d: 5, obj: '5.1', min: 6, title: 'Sort governance documents',
  brief: '<p>The document library at Ridgeline Credit Union mixes rules, instructions, and advice. Identify the document type of each statement.</p><p>Then match each situation to the policy or plan that governs it.</p>',
  evidence: [{ tab: 'Document types', html: table(['Type', 'Content'], [['Policy', 'States what management requires and why'], ['Standard', 'Sets a mandatory, measurable requirement'], ['Procedure', 'Lists the steps of a task in order'], ['Guideline', 'Recommends a practice that is optional']]) }],
  tasks: [
    pick('g', 'Statements from the library', ['Statement', 'Document type'], ['Guideline', 'Policy', 'Procedure', 'Standard'], [
      ['Ridgeline protects member information from unauthorized access, and every employee shares this duty', 'Policy'],
      ['Passwords contain at least 15 characters', 'Standard'],
      ['Step 1, open the console. Step 2, select the account. Step 3, choose Disable.', 'Procedure'],
      ['Consider a passphrase of four unrelated words', 'Guideline'],
      ['Servers use TLS 1.2 or TLS 1.3', 'Standard'],
      ['Teams are encouraged to compare new designs with the vendor reference architecture', 'Guideline']]),
    pick('p', 'Governing documents', ['Situation', 'Document'], ['Acceptable use policy', 'Bring your own device policy', 'Business continuity plan', 'Clean desk policy', 'Data retention policy', 'Disaster recovery plan'], [
      ['An employee leaves printed loan files on a desk overnight', 'Clean desk policy'],
      ['An employee uses a company laptop to operate a private online store', 'Acceptable use policy'],
      ['An employee wants to read company email on a personal phone', 'Bring your own device policy'],
      ['A manager asks how long to keep closed account records', 'Data retention policy'],
      ['Branches must serve members by hand while all systems are down', 'Business continuity plan'],
      ['Engineers must restore the core banking servers at a second site', 'Disaster recovery plan']])],
  why: ['A policy states a goal and a duty. It leaves the exact numbers to a standard and the exact steps to a procedure.', 'A standard is mandatory and measurable. An auditor can test a password length or a TLS version.', 'The words consider and encouraged mark optional advice, so those statements are guidelines.', 'A business continuity plan keeps the business in operation during a disruption. A disaster recovery plan restores the technology, and it supports the continuity plan.']
},
{
  id: 'vendor-agreements', d: 5, obj: '5.3', min: 8, title: 'Manage the risk of a payment vendor',
  brief: '<p>Ridgeline Credit Union is selecting a payment processor. Match each need to the correct request or agreement.</p><p>Then use the service report to decide whether the processor kept its promise.</p>',
  evidence: [
    { tab: 'Service report', html: '<p>The agreement promises 99.9 percent availability in each month. The month had 30 days, or 43,200 minutes.</p>' + table(['Outage', 'Length'], [['June 4', '18 minutes'], ['June 17', '35 minutes'], ['June 26', '12 minutes']]) },
    { tab: 'Vendor file', html: '<p>The contract contains a right-to-audit clause. The processor supplied a SOC 2 Type I report. The brother of the purchasing manager owns part of the processor, and the file contains no disclosure.</p>' }],
  tasks: [
    pick('r', 'Requests to vendors', ['Need', 'Request'], ['Request for information', 'Request for proposal', 'Request for quote'], [
      ['Learn which kinds of payment services exist before writing requirements', 'Request for information'],
      ['Receive a detailed solution and a price for a complex set of requirements', 'Request for proposal'],
      ['Receive a price for 200 card readers of a known model', 'Request for quote']]),
    pick('g', 'Agreements', ['Need', 'Agreement'], ['Master services agreement', 'Memorandum of understanding', 'Non-disclosure agreement', 'Service-level agreement', 'Statement of work'], [
      ['Protect confidential information that both sides share during the evaluation', 'Non-disclosure agreement'],
      ['Set the general terms that will govern every future project', 'Master services agreement'],
      ['Define the tasks, deliverables, and dates of one project', 'Statement of work'],
      ['Set a measurable availability target and a penalty', 'Service-level agreement'],
      ['Record the shared intentions of two credit unions before a formal contract', 'Memorandum of understanding']]),
    { type: 'form', id: 'f', title: 'Vendor review', fields: [
      txt('max', 'Longest permitted downtime for the month in minutes, with one decimal place', '43.2'),
      txt('act', 'Actual downtime for the month in minutes. Enter a whole number', '65'),
      sel('met', 'Did the processor meet the availability target', ['No', 'Yes'], 'No'),
      sel('soc', 'Which report shows that controls operated effectively over several months', ['SOC 2 Type I', 'SOC 2 Type II', 'Vulnerability scan summary'], 'SOC 2 Type II'),
      sel('coi', 'Which problem does the ownership by a relative create', ['Conflict of interest', 'Data sovereignty', 'Vendor lock-in'], 'Conflict of interest')] }],
  why: ['A target of 99.9 percent permits 0.1 percent of 43,200 minutes, or 43.2 minutes. The outages total 65 minutes, so the processor missed the target.', 'A request for information explores the market. A request for proposal asks for a solution. A request for quote asks for the price of a known item.', 'A master services agreement sets lasting terms, and each statement of work adds the details of one project.', 'A SOC 2 Type I report describes the design of controls on one date. A Type II report tests their operation over a period.', 'The purchasing manager could favor a relative. Disclosure and removal from the decision address the conflict.']
},
{
  id: 'privacy-requests', d: 5, obj: '5.4', min: 8, title: 'Answer privacy requests and apply retention rules',
  brief: '<p>You support the privacy officer at Ridgeline Credit Union. Today is March 10, 2027. Identify the right behind each member request.</p><p>Then decide whether to keep or delete each record.</p>',
  evidence: [
    { tab: 'Retention schedule', html: table(['Record', 'Keep for'], [['Closed loan files', '7 years after the loan closes'], ['Lobby video', '90 days'], ['Applications from job candidates who were not hired', '2 years after the decision']]) },
    { tab: 'Legal hold', html: '<p>Ordered on February 1, 2027. Keep every record about the Oak Street branch robbery of January 8, 2027. The hold includes video from that branch for January 8. The hold overrides the retention schedule until the legal department ends it.</p>' }],
  tasks: [
    pick('g', 'Member requests', ['Request', 'Right'], ['Data correction', 'Opt-out', 'Restriction of processing', 'Right to be forgotten'], [
      ['Please fix the spelling of my name and my birth date', 'Data correction'],
      ['Please erase the profile that you built when I requested a quote', 'Right to be forgotten'],
      ['Please stop sharing my contact information with your marketing partners', 'Opt-out'],
      ['Please store my data but stop using it while we settle our dispute', 'Restriction of processing']]),
    pick('r', 'Records on March 10, 2027', ['Record', 'Decision'], ['Delete', 'Keep'], [
      ['Loan file, closed June 30, 2019', 'Delete'], ['Loan file, closed June 30, 2021', 'Keep'], ['Lobby video, Main Street branch, November 20, 2026', 'Delete'], ['Lobby video, Oak Street branch, January 8, 2027', 'Keep'], ['Application from a candidate rejected on February 15, 2025', 'Delete']]),
    { type: 'form', id: 'f', title: 'Roles and duties', fields: [
      sel('ctl', 'Ridgeline decides why and how a mailing company uses member addresses. Which role does Ridgeline hold', ['Data subject', 'Data processor', 'Data controller'], 'Data controller'),
      sel('hold', 'On May 1, the Oak Street video is more than 90 days old and the hold is still active. What should staff do', ['Delete the video under the schedule', 'Keep the video until the legal department ends the hold', 'Keep the video for 7 years'], 'Keep the video until the legal department ends the hold'),
      sel('aml', 'Which training teaches tellers to recognize a series of deposits that avoids a reporting limit', ['Anti-bribery', 'Anti-money laundering', 'Clean desk'], 'Anti-money laundering')] }],
  why: ['The controller decides the purpose and the method of processing. The mailing company is the processor because it acts on instructions.', 'The loan that closed on June 30, 2019 passed its 7-year limit on June 30, 2026. The loan that closed in 2021 stays until June 30, 2028.', 'The Main Street video is 110 days old, so its 90-day period has ended. The candidate file passed its 2-year limit on February 15, 2027.', 'A legal hold overrides the retention schedule. Deletion of held evidence can bring court sanctions.', 'Privacy rights have limits. A retention law or a legal hold can require an organization to keep data that a person asks it to erase.']
},
{
  id: 'penetration-test', d: 5, obj: '5.5', min: 8, title: 'Compare a penetration test with its rules',
  brief: '<p>An outside company tested the public systems of Ridgeline Credit Union last night. Compare its activity log with the rules of engagement and flag every entry that broke a rule.</p><p>Then identify the assessment terms.</p>',
  evidence: [{ tab: 'Rules of engagement', html: table(['Rule', 'Detail'], [['Addresses in scope', '203.0.113.0/28, which is 203.0.113.0 through 203.0.113.15'], ['Test period', '22:00 to 04:00'], ['Forbidden methods', 'Denial of service, and contact with employees other than the named contact'], ['Limit after access', 'Record proof, then stop. Do not copy member data.'], ['Notice', 'Call the named contact before the test begins']]) }],
  tasks: [
    { type: 'spot', id: 's', title: 'Tester activity log', parts: [
      { t: '21:50. Called the named contact to announce the test.' },
      { t: '22:15. Scanned the ports of 203.0.113.5.' },
      { t: '23:40. Signed in to 203.0.113.12 with a default password, took one screenshot of the menu, and signed out.' },
      { t: '00:30. Scanned the ports of 203.0.113.21.', bad: true },
      { t: '01:10. Sent 90,000 requests per second to 203.0.113.5 until it stopped responding.', bad: true },
      { t: '02:20. Called the help desk as an employee and requested a new password.', bad: true },
      { t: '04:35. Tested the login form on 203.0.113.8.', bad: true }] },
    pick('g', 'Assessment terms', ['Description', 'Term'], ['Active reconnaissance', 'Known environment', 'Partially known environment', 'Passive reconnaissance', 'Unknown environment'], [
      ['The tester receives source code, diagrams, and administrator accounts', 'Known environment'],
      ['The tester receives only the name of the organization', 'Unknown environment'],
      ['The tester receives a standard user account and a list of addresses', 'Partially known environment'],
      ['The tester reads public job advertisements and domain registration records', 'Passive reconnaissance'],
      ['The tester sends probes to the ports of a server', 'Active reconnaissance']]),
    { type: 'form', id: 'f', title: 'Audit types', fields: [
      sel('gapan', 'Management compares current controls with a framework to find missing controls. Which activity is this', ['Gap analysis', 'Penetration test', 'Tabletop exercise'], 'Gap analysis'),
      sel('ind', 'A regulator wants an opinion from a party with no interest in the result. Which engagement fits', ['Self-assessment', 'Internal audit', 'Independent third-party audit'], 'Independent third-party audit')] }],
  why: ['A /28 network contains 16 addresses. The address 203.0.113.21 is outside the range, so the scan reached a system without permission.', 'The flood of requests was a denial of service. The help desk call was contact with an employee. The rules forbid both.', 'The last test began at 04:35, after the period ended at 04:00.', 'The sign-in to 203.0.113.12 followed the rules. The address was in scope, and the tester recorded proof and stopped.', 'Passive reconnaissance uses public sources and never contacts the target. Active reconnaissance sends traffic that the target can record.']
},
{
  id: 'awareness-program', d: 5, obj: '5.6', min: 8, title: 'Use phishing results to plan training',
  brief: '<p>Ridgeline Credit Union sent a practice phishing message to 200 employees. Use the results to measure the program and to select the next training.</p>',
  evidence: [{ tab: 'Practice results', html: table(['Department', 'Messages', 'Clicked the link', 'Reported the message'], [['Finance', '40', '10', '8'], ['Lending', '60', '6', '30'], ['Technology', '20', '1', '15'], ['Tellers', '80', '12', '12'], ['Total', '200', '29', '65']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Program measures', fields: [
      txt('click', 'Click rate for all employees as a percentage with one decimal place', '14.5', '', ['14.5%', '14.5 %']),
      txt('rep', 'Report rate for all employees as a percentage with one decimal place', '32.5', '', ['32.5%', '32.5 %']),
      sel('worst', 'Which department had the highest click rate', ['Finance', 'Lending', 'Technology', 'Tellers'], 'Finance'),
      sel('quiet', 'Which department had the lowest report rate', ['Finance', 'Lending', 'Technology', 'Tellers'], 'Tellers')] },
    pick('g', 'Training types', ['Situation', 'Training type'], ['Corrective', 'Initial', 'Ongoing', 'Targeted'], [
      ['A new teller completes security lessons before receiving an account', 'Initial'],
      ['All employees complete a short lesson every month', 'Ongoing'],
      ['Finance employees practice how to recognize false invoices', 'Targeted'],
      ['An employee who entered a password on the practice page meets with a trainer', 'Corrective']]),
    { type: 'form', id: 'h', title: 'Correct employee actions', fields: [
      sel('bec', 'An email from the chief executive asks Finance to send a vendor payment to a new account today. What should the employee do', ['Call the vendor at the number already on file', 'Reply to the email and ask for confirmation', 'Send the payment and report it later'], 'Call the vendor at the number already on file'),
      sel('usb', 'A visitor offers a charging cable at a conference. What should the employee do', ['Use the cable with a phone only', 'Use the cable after the laptop locks', 'Use a personal charger and cable'], 'Use a personal charger and cable'),
      sel('metric', 'Which result shows that employees help the security team to detect attacks sooner', ['A higher report rate', 'A longer training video', 'A larger number of messages'], 'A higher report rate')] }],
  why: ['The click rate is 29 divided by 200, or 14.5 percent. The report rate is 65 divided by 200, or 32.5 percent.', 'Tellers clicked 12 times and Finance clicked 10 times, but Finance has half as many employees. Its rate is 25 percent, and the rate for tellers is 15 percent.', 'Tellers reported 15 percent of their messages, which is below the 20 percent of Finance. A program needs both measures.', 'A reply goes to the attacker who controls the mailbox or the false address. A call to a known number uses a separate path.', 'A cable can contain a hidden computer that sends keystrokes or copies data. A locked screen does not remove that risk, and phones are also at risk.']
},
];
