import{$ as e,A as c,F as n,K as r,M as i,Q as a,U as o,W as s,d,nt as l,tt as u}from"./index-Bi_kN31u.js";import"./legacy-CFOJ7o4M.js";import{t}from"./MultipleChoice-BCyg1-sT.js";import{t as f}from"./CodeBlock-dwl0R5hi.js";import{t as p}from"./Signal-BR8fKbi3.js";import{t as m}from"./Term-CZN4LBfG.js";var h={title:`Controlling Program Flow with Conditionals`},g=i(`<p>Python evaluates <code>port == 22 or 80</code> as <code>(port == 22) or (80)</code>. Because
    any non-zero integer has positive <!> (<code>bool(80)</code> is <code>True</code>), the branch always executes—even for port <code>9999</code>. Always use <code>in</code> with a tuple or set instead.</p>`),_=i(`<strong><code>ipaddress</code></strong> module`,1),v=i(`<h1>Controlling Program Flow with Conditionals</h1> <p>With the addressing rules clear, let us teach Python how to make yes/no decisions.</p> <h2>Comparison Operators and <code>if</code> / <code>elif</code> / <code>else</code></h2> <p>Comparison expressions always evaluate to a <code>bool</code> (<code>True</code> or <code>False</code>): <code>==</code> (equal), <code>!=</code> (not equal), <code>&lt;</code>, <code>&lt;=</code>, <code>&gt;</code>, and <code>&gt;=</code>.</p> <p>Notice how <strong>indentation (4 spaces)</strong> defines which lines belong inside each branch,
  and every branch header ends with a <strong>colon (<code>:</code>)</strong>:</p> <!> <p>Python checks conditions <strong>from top to bottom</strong> and stops at the <strong>first branch that is <code>True</code></strong>. Placing a broad condition too early
  shadows the specific branches beneath it!</p> <h2>Compound Logic (<code>and</code>, <code>or</code>, <code>not</code>) and Membership (<code>in</code>)</h2> <p>Use <code>and</code> when <em>both</em> requirements must hold, <code>or</code> when <em>either</em> suffices, and <code>not</code> to flip a boolean:</p> <!> <p>For checking multiple allowed values, prefer <strong><code>in</code></strong> over repeating <code>or</code>—it avoids one of Python's sneakiest beginner bugs:</p> <!> <!> <h2>Why You Must NEVER Compare IP Addresses as Strings</h2> <p>It is tempting to write <code>if "192.0.2." in candidate_ip:</code>—and it fails catastrophically:</p> <ul><li><code>"192.0.2." in "192.0.2.999"</code> evaluates to <strong><code>True</code></strong> (not
    even a valid IP!).</li> <li><code>"10.0.0.1" in "10.0.0.100"</code> evaluates to <strong><code>True</code></strong> (substring trap!).</li> <li><code>"10.0.0.10" &lt; "10.0.0.2"</code> evaluates to <strong><code>True</code></strong> alphabetically even though <code>10 &gt; 2</code>!</li></ul> <p>Python's built-in <!> solves every one of those flaws using real binary math:</p> <!> <p>Passing a malformed string like <code>"not-an-ip"</code>—or mixing an IPv4 CIDR with an IPv6
  address—needs careful handling. Note also that passing <code>"192.0.2.5/24"</code> to <code>ip_network(..., strict=True)</code> raises <code>ValueError</code> because host bits are
  set; use <code>strict=False</code> when you want Python to normalize a host IP to its parent
  network automatically.</p> <h2>Gentle Preview: Catching Bad Input with 3 Lines of <code>try</code>/<code>except</code></h2> <p>We will unpack exception handling thoroughly in Week 5, but seeding one tiny 3-line safety net
  right now keeps your scope checker from crashing when a user types <code>"abc"</code>:</p> <!> <p>When <code>ipaddress.ip_address()</code> raises a <code>ValueError</code>, Python jumps straight
  to <code>except ValueError:</code> instead of halting with a traceback. Think of <code>try</code>/<code>except</code> as a padded catch mat placed directly beneath one risky
  line.</p> <h2>Quick Check: Branch Ordering and String Comparisons</h2> <!>`,1);function y(i,h){e(h,!1),d();var y=v(),b=r(s(y),10);f(b,{lang:`python`,caption:`Classifying a port number with if / elif / else`,get code(){return`port = 22

if port < 1 or port > 65535:
    print("[INVALID] Port outside 1-65535.")
elif port <= 1023:
    print("[SYSTEM] Well-known port.")
elif port <= 49151:
    print("[USER] Registered port.")
else:
    print("[DYNAMIC] Ephemeral port.")`}});var x=r(b,8);f(x,{lang:`python`,caption:`Combining authorization flags with and, or, and not`,get code(){return`auth_signed = True
in_scope = True
is_excluded = False

if auth_signed and in_scope and not is_excluded:
    print("[PROCEED] Target is authorized.")
else:
    print("[BLOCKED] Do not send packets.")`}});var S=r(x,4);p(S,{kind:`mistake`,title:"The `or 80` Truthiness Trap",children:(e,i)=>{var a=g(),s=r(o(a),5);m(s,{id:`truthiness`,children:(e,r)=>{u();var i=n(`truthiness`);c(e,i)},$$slots:{default:!0}}),u(9),l(a),c(e,a)},$$slots:{default:!0}});var C=r(S,2);f(C,{lang:`python`,caption:`Avoiding the truthiness trap with membership testing`,get code(){return`# BUGGY: 80 is non-zero (truthy!), so this branch ALWAYS runs!
# if port == 22 or 80:

# CLEAN: check membership in a tuple or set
if port in (22, 80, 443):
    print("Common web or SSH port.")`}});var w=r(C,8),T=r(o(w));m(T,{id:`ipaddress_mod`,children:(e,n)=>{var r=_();u(),c(e,r)},$$slots:{default:!0}}),u(),l(w);var E=r(w,2);f(E,{lang:`python`,caption:`Exact CIDR membership checking with ipaddress`,get code(){return`import ipaddress

net = ipaddress.ip_network("192.0.2.0/24", strict=True)
addr = ipaddress.ip_address("192.0.2.25")

print(addr in net)          # True
print(addr.version)         # 4
print(addr.is_loopback)     # False
print(addr.is_link_local)   # False`}});var D=r(E,8);f(D,{lang:`python`,caption:`Guarding ip_address() against malformed input`,get code(){return`try:
    addr = ipaddress.ip_address("not-an-ip")
except ValueError:
    print("[INVALID] Please enter a valid IPv4 or IPv6 address.")`}});var O=r(D,6);t(O,{id:`ch02_prac_shadow`,question:"In a port classifier, suppose a student puts `if port <= 49151:` BEFORE `elif port <= 1023:`. What happens when `port = 22`?",options:[`Python prints the User/Registered label because the first True branch wins and shadows the narrower check`,"Python automatically chooses the more specific `elif port <= 1023:` branch",`Python runs both branches and prints both labels`,`Python raises an IndentationError because the numbers are out of order`],correct:0,correctFeedback:`Correct. Python evaluates branches strictly from top to bottom and exits the chain after the first True condition.`,incorrectFeedback:`Python does not reorder branches by specificity; whichever condition is True first runs, shadowing any matching branches below it.`}),c(i,y),a()}export{y as default,h as pageConfig};