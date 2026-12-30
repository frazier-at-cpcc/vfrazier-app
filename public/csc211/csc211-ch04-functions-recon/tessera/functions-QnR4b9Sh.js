import{B as e,D as s,L as n,R as r,T as i,X as a,Y as o}from"./index-Oxu-HAiG.js";import"./legacy-CA7XmIEu.js";import{t}from"./MultipleChoice-Zl6roKui.js";import{t as c}from"./CodeBlock-b75-MZgo.js";import{t as l}from"./Signal-JA2CDbXs.js";import{t as u}from"./Term-BzxGhazc.js";var d={title:`Functions: One Clear Job Each`},f=s(`<strong>function</strong>`),p=s(`<p>If your automated test suite reports <code>AssertionError: None != 'bc:24:11'</code>, check the
    helper function first. Even if the right text appeared on your screen, forgetting <code>return</code> causes Python to hand back <code>None</code>.</p>`),m=s(`<strong>local</strong>`),h=s(`<h1>Functions: One Clear Job Each</h1> <p>Think of a <!> (<code>def</code>) as a
  labeled kitchen appliance: raw ingredients go in (<strong>parameters</strong>), work happens
  inside, and a finished result comes out (<strong><code>return</code></strong>). Every function
  should perform one clear, testable job and include a short docstring explaining what it accepts
  and returns.</p> <!> <h2>Parameters, Default Values, and Calling Functions</h2> <p>Functions become even more reusable when you provide sensible default parameter values (such as <code>sep: str = ":"</code>). Callers can pass only the required arguments for the common case or
  override the optional parameter when an exception arises—just like Lab 4's <code>apply_mac_change(..., dry_run=True)</code> defaults to safe preview mode.</p> <!> <h2><code>return</code> vs. <code>print()</code>: The #1 Week 4 Distinction</h2> <p>Beginners constantly write <code>print(result)</code> inside a helper function instead of <code>return result</code>. Here is why that breaks:</p> <ul><li><strong><code>print()</code></strong> paints characters onto the terminal for a human to read,
    and hands back <strong><code>None</code></strong> to your program!</li> <li><strong><code>return</code></strong> hands the actual data back to the caller so another
    function—or <code>verify_lab04.py</code>—can test, save, or compare it.</li></ul> <!> <!> <h2>Local Scope: Keep Helpers Self-Contained</h2> <p>Keep variables created inside a function <!> to
  that function (avoid editing global variables inside helpers). Clean parameters in and clean
  return values out make your functions predictable, easier to unit-test, and dramatically easier to
  modify during your live Midterm Practical walkthrough.</p> <h2>Practice Check</h2> <!>`,1);function g(s){var d=h(),g=e(r(d),2),_=e(n(g));u(_,{id:`python_function`,children:(e,s)=>{var n=f();i(e,n)},$$slots:{default:!0}}),o(7),a(g);var v=e(g,2);c(v,{lang:`python`,caption:`Single-purpose helper with type hints and a docstring`,code:`def is_privileged_port(port: int) -> bool:
    """Return True if port falls in the IANA System range (1-1023)."""
    return 1 <= port <= 1023`});var y=e(v,6);c(y,{lang:`python`,caption:`Reusable function with a default parameter value`,code:`def normalize_mac(raw_mac: str, sep: str = ":") -> str:
    """Trim whitespace, lowercase hex digits, and normalize separator."""
    cleaned = raw_mac.strip().lower()
    return cleaned.replace("-", sep)

target_mac = normalize_mac("BC-24-11-AA-BB-CC")
print(target_mac)  # bc:24:11:aa:bb:cc`});var b=e(y,8);c(b,{lang:`python`,caption:`Side-by-side comparison using RFC 5737 TEST-NET-1 (192.0.2.10)`,code:`# Broken helper: prints to screen, returns None
def format_host_bad(ip: str, port: int) -> None:
    print(f"{ip}:{port}")

# Working helper: returns data for callers and tests
def format_host_good(ip: str, port: int) -> str:
    """Return an ip:port target label."""
    return f"{ip}:{port}"

bad = format_host_bad("192.0.2.10", 443)    # prints 192.0.2.10:443; bad is None!
good = format_host_good("192.0.2.10", 443)  # good is "192.0.2.10:443"`});var x=e(b,2);l(x,{kind:`mistake`,title:`Printing inside helper functions`,children:(e,s)=>{var n=p();i(e,n)},$$slots:{default:!0}});var S=e(x,4),C=e(n(S));u(C,{id:`local_scope`,children:(e,s)=>{var n=m();i(e,n)},$$slots:{default:!0}}),o(),a(S);var w=e(S,4);t(w,{id:`prac_func_scope`,question:`A teammate writes def count_open(ports): total = len(ports); return total. After running result = count_open([22, 80, 443]), what happens if the main script executes print(total)?`,options:[`It prints 3 because total was assigned inside count_open().`,`It raises a NameError because total is local to count_open() and does not exist outside it.`,`It prints None because functions erase variables before returning.`,`It prints [22, 80, 443] because local variables bind to the first argument.`],correct:1,optionFeedback:[`Variables created inside a function live in local scope only, so main cannot read total directly.`,`Correct. total exists only inside count_open(); main receives the returned value through result instead.`,`Returning a value hands it back to the caller, and local variables simply go out of scope rather than turning into None globally.`,`Python never binds a local variable name to the argument object in the caller namespace.`],correctFeedback:`Nice! Returning values instead of relying on global state keeps helper functions clean and testable.`}),i(s,d)}export{g as default,d as pageConfig};