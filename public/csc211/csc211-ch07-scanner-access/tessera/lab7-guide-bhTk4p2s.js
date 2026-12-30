import{$ as e,A as a,H as n,O as r,W as i}from"./index-k43tUMhs.js";import"./legacy-GRE3Bupj.js";import{t}from"./Callout-C0Mw1nFF.js";import{t as o}from"./CodeBlock-DA48BhMz.js";import{t as s}from"./Signal-CNbqFWgw.js";var c={title:`Gate B Lab 7, Mini-Finding #3 & Defender's View`},l=a(`<p><strong>What <code>python3 verify_lab07.py</code> Checks (10 Automated Tests):</strong></p> <ol><li>Module imports cleanly.</li> <li><code>parse_port_spec()</code> sorts, deduplicates, and rejects reversed/invalid ranges.</li> <li><code>is_in_scope()</code> enforces randomized RFC 5737 scope checks.</li> <li><code>lookup_service()</code> resolves port <code>22</code> and handles unlisted port <code>61234</code>.</li> <li><code>check_password_policy()</code> matches NIST SP 800-63B Rev. 4 (MFA on/off + blocklist).</li> <li><code>scan_config_for_secrets()</code> finds 3 CWE-798 keys, skips comments/<code>&#36;&#123;ENV&#125;</code>, and redacts.</li> <li><code>kev_stub</code> helpers imported and resolve offline port-21 <code>MEDIUM</code> exposure note.</li> <li>CLI exits with code <code>3</code> and <code>[BLOCKED]</code> on <code>203.0.113.99</code>.</li> <li>CLI <code>--audit-config</code> finds 3 CWE-798 keys and redacts values offline.</li> <li>CLI <code>--audit-passwords</code> reports <code>[PASS]</code>/<code>[FAIL]</code> without leaking raw passwords.</li></ol>`,1),u=a(`<p>Before submitting Lab 7, take five minutes to sit in the blue team's chair and answer these
    three prompts in your submission notes:</p> <ol><li><strong>Log Correlation:</strong> Check the target host's FTP/auth log immediately after
      running <code>--check-ftp</code> and your TCP scan. Which timestamp, source IP, and username
      (<code>anonymous</code>) appeared?</li> <li><strong>Detection Signal:</strong> What pattern distinguishes a sequential port scan hitting
      12 ports in under a second from ordinary user browsing—and how would adding <code>--delay</code> alter that alert?</li> <li><strong>Highest-Leverage Hardening:</strong> Rank the three fastest fixes for the findings
      you uncovered (for example: disable anonymous FTP / Telnet, move secrets from <code>.ini</code> files into environment variables or a vault, enforce NIST SP 800-63B Rev. 4 + MFA, and patch
      KEV-listed exposures first).</li></ol>`,1),d=a(`<h1>Gate B Lab 7, Mini-Finding #3 &amp; Defender's View</h1> <p>Open <code>labs/week07/README.md</code>. Pre-staged fixtures
  (<code>sample_app_config.ini</code>, <code>sample_passwords.txt</code>, <code>breached_blocklist.txt</code>, <code>sample_kev_map.json</code>) and helper <code>kev_stub.py</code> keep your coding focused cleanly inside 6 lab hours.</p> <h2>Pre-Built Helper: <code>kev_stub.py</code></h2> <p>You do not need to write <code>kev_stub.py</code> from scratch—<code>starter_lab07.py</code> already imports both helpers so open ports automatically pick up offline exposure notes:</p> <!> <h2>Step-by-Step Build Roadmap (<code># TODO 1–5</code>)</h2> <ol><li><strong><code># TODO 1 — parse_port_spec(spec)</code>:</strong> Split on <code>','</code>,
    handle single ports and <code>'start-end'</code> ranges, reject reversed ranges
    (<code>100-20</code>), ports outside <code>1..65535</code>, and empty results with <code>ValueError</code>, then return a sorted unique list of ints.</li> <li><strong><code># TODO 2 — is_in_scope(ip_str, scope_cidr)</code>:</strong> Reuse Week 2's <code>ipaddress</code> guard; return <code>False</code> on invalid syntax or IPv4/IPv6 version
    mismatch. <em>(Design note: carried forward standalone in <code>starter_lab07.py</code> so <code>labs/week07/</code> runs without <code>PYTHONPATH</code> setup; extract into a shared
    package in multi-file production toolkits.)</em></li> <li><strong><code># TODO 3 — lookup_service(port)</code>:</strong> Wrap <code>socket.getservbyport(port, 'tcp')</code> in <code>try</code>/<code>except OSError:</code> returning <code>"unknown"</code> for unlisted ports.</li> <li><strong><code># TODO 4 — check_password_policy(password, blocklist, mfa_enabled)</code>:</strong> Set <code>min_len = 8 if mfa_enabled else 15</code>. Reject if <code>password.lower() in blocklist</code> or <code>len(password) &lt; min_len</code>.</li> <li><strong><code># TODO 5 — scan_config_for_secrets(config_path)</code>:</strong> Stream lines,
    skip blank and comment (<code>#</code> or <code>;</code>) lines, match <code>SECRET_LINE_RE</code>, ignore placeholders
    (<code>&#123;'', 'none', 'changeme_env', '&#36;&#123;env&#125;'&#125;</code>), and return
    redacted dictionaries using <code>val[:2] + '*' * max(len(val) - 2, 4)</code>.</li></ol> <h2>Verification &amp; Parity Commands</h2> <h3>Offline Hygiene Audits</h3> <!> <h3>Scope Proof, Authorized Scan, <code>nmap -sT</code> Parity &amp; Self-Checker</h3> <!> <!> <h2>Mini-Finding Card #3</h2> <p>Attach <strong>Mini-Finding Card #3</strong> covering <strong>one</strong> exposed service (e.g.,
  anonymous FTP / Telnet / MySQL), <strong>one</strong> CWE-798 hardcoded secret, or <strong>one</strong> NIST SP 800-63B Rev. 4 password-policy issue:</p> <!> <!>`,1);function f(a){var c=d(),f=i(n(c),8);o(f,{code:`"""Pre-built CTL helper stub for CSC 211 Lab 07: offline KEV/exposure lookup."""
import json
from pathlib import Path


def load_kev_risk_map(json_path: Path) -> dict[str, dict]:
    """Load the illustrative offline port-to-exposure risk map."""
    with json_path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def lookup_exposure_note(port: int, risk_map: dict[str, dict]) -> dict | None:
    """Return risk entry for an open TCP port if present in the map."""
    return risk_map.get(str(port))`,lang:`python`,caption:`labs/week07/kev_stub.py — offline CISA KEV teaching stub`});var p=i(f,10);o(p,{code:`# Offline CWE-798 secret scan (redacted output)
python3 starter_lab07.py --audit-config fixtures/sample_app_config.ini

# Offline NIST SP 800-63B Rev. 4 password-policy check (add --mfa for 8-char MFA rule)
python3 starter_lab07.py --audit-passwords fixtures/sample_passwords.txt
python3 starter_lab07.py --audit-passwords fixtures/sample_passwords.txt --mfa`,lang:`bash`,caption:`Run offline CWE-798 and NIST SP 800-63B Rev. 4 checks (zero network)`});var m=i(p,4);o(m,{code:`# 1. Scope-block safety proof (expect [BLOCKED] on stderr and exit code 3)
python3 starter_lab07.py 203.0.113.99 --scope 192.0.2.0/24 -p 22
echo $?

# 2. Authorized scan with banner, anonymous FTP check, KEV risk notes, and JSON export
python3 starter_lab07.py <your_assigned_target_ip> --scope <your_lab_cidr> \\
    -p 21,22,23,80,135,139,443,445,3306,3389,5985,8080 \\
    --banner --check-ftp --json scan_results.json

# 3. Ground-truth cross-check against nmap TCP connect scan
nmap -sT -p 20-100 --reason <your_assigned_target_ip>

# 4. Run the randomized self-checker (target: 10 passed, 0 failed)
python3 verify_lab07.py`,lang:`bash`,caption:`Full Gate B validation workflow in labs/week07/`});var h=i(m,2);t(h,{type:`info`,children:(a,n)=>{var i=l();e(2),r(a,i)},$$slots:{default:!0}});var g=i(h,6);o(g,{code:`### Mini-Finding Card #3
- **Title:** [e.g., Anonymous FTP Enabled on Lab Target (CWE-287) OR Hardcoded DB Secret (CWE-798)]
- **Asset / Scope:** [RFC 5737 or assigned lab IP / fixture file + line number]
- **Framework Tags:** [MITRE TA0001 / TA0006 / T1078 / T1190 / T1552 · CWE-287 / CWE-521 / CWE-798]
- **Severity / KEV Note:** [MEDIUM / HIGH — cite exposure_note or CISA KEV rationale]
- **Evidence (REDACTED!):** [Never paste raw secrets/passwords; mask as val[:2] + "******"]
- **Remediation:** [Concrete fix: disable anon FTP, migrate to SFTP/SSH, env vars, or NIST 63B Rev. 4]
- **Verification:** [How you re-tested and confirmed [PASS] or closed status]`,lang:`markdown`,caption:`Structured template for Mini-Finding Card #3 (always redact secrets!)`});var _=i(g,2);s(_,{kind:`defender`,title:`5-Minute Defender's View`,children:(a,n)=>{var i=u();e(2),r(a,i)},$$slots:{default:!0}}),r(a,c)}export{f as default,c as pageConfig};