import{$ as e,B as s,D,Q as r,U as i,V as a,k}from"./index-BbSeavmD.js";import"./legacy-tL0izJO7.js";import{t}from"./CodeBlock-DbkCVGwN.js";import{t as c}from"./Signal-5LgCRuyw.js";import{t as l}from"./Term-DvJfJdNL.js";var u={title:`Variables, Types, Input & f-Strings`},d=k(`<p>Remember a rule that trips up every beginner once: <strong><code>=</code> means "store this
    value inside the label"</strong>, <em>not</em> "check if two things are equal" (that is <code>==</code>, coming in Week 2!).</p>`),f=k(`<strong>type</strong>`),p=k(`<p><strong><code>input()</code> ALWAYS returns a <code>str</code> (string)—even when the user
    types <code>22</code>!</strong></p>`),m=k(`<strong>f-string</strong>`),h=k(`<h1>Your First Python Program (Zero Prior Coding Assumed)</h1> <p>Now let us write real Python! Think of Python as giving precise, step-by-step instructions to a
  very fast, very literal assistant. Python reads your script from <strong>top to bottom</strong>,
  one line at a time.</p> <h2>Saying Hello with <code>print()</code></h2> <p>Open a terminal and type <code>python3</code> to peek at the interactive prompt
  (<code>&gt;&gt;&gt;</code>), or save lines into a <code>.py</code> file with <code>nano</code>.
  Your very first instruction displays text:</p> <!> <p>Text wrapped in matching quotes (<code>"..."</code> or <code>'...'</code>) is called a <strong>string</strong>. If you mix quotes or forget a closing parenthesis, Python politely stops
  and tells you where to look.</p> <h2>Variables: Labeled Boxes in Memory</h2> <p>A <strong>variable</strong> gives a readable name to a value so you can reuse it later. Picture a
  cardboard moving box with a neat label slapped on the front—the label is the variable name, and
  whatever you put inside is the value.</p> <!> <p>Notice our naming style: <strong><code>snake_case</code></strong> (all lowercase, words separated
  by underscores). Good variable names explain themselves—<code>target_port</code> is vastly clearer
  than <code>x</code>.</p> <!> <h2>The Four Core Data Types You Will Use Every Week</h2> <p>Every value in Python has a <!>, and Python cares
  deeply about types because different types allow different actions:</p> <table><thead><tr><th scope="col">Type</th><th scope="col">Python Name</th><th scope="col">Example</th><th scope="col">What It Represents in Security Work</th></tr></thead><tbody><tr><td>Text</td><td><code>str</code></td><td><code>"192.0.2.10"</code>, <code>"ssh"</code></td><td>Hostnames, IP strings, banners, log lines, usernames</td></tr><tr><td>Whole number</td><td><code>int</code></td><td><code>22</code>, <code>443</code>, <code>1024</code></td><td>Port numbers, failed-login counts, retry limits</td></tr><tr><td>Decimal number</td><td><code>float</code></td><td><code>0.5</code>, <code>1.5</code>, <code>12.4</code></td><td>Socket timeouts, elapsed latency in milliseconds</td></tr><tr><td>Logical flag</td><td><code>bool</code></td><td><code>True</code>, <code>False</code></td><td>Scope status (<code>in_scope</code>), authorization flag</td></tr></tbody></table> <p>Curious what type a variable holds? Ask Python with <code>type()</code>:</p> <!> <h2>Asking the User with <code>input()</code> — and the Golden Trap</h2> <p>Python's <code>input()</code> pauses your script, displays a prompt, and returns whatever the
  user typed:</p> <!> <p>Adding <code>.strip()</code> quietly trims accidental leading or trailing spaces—a tiny habit
  that prevents sneaky bugs.</p> <!> <p>Look what happens if you forget to convert a string to an integer before doing math:</p> <!> <p>When you want a whole number from <code>input()</code>, wrap it in <strong><code>int(...)</code></strong>.
  When you want a decimal (like a timeout), wrap it in <strong><code>float(...)</code></strong>.
  (In Week 2 we will lightly introduce catching typos safely with <code>try</code>/<code>except</code>,
  and unpack error handling fully in Week 5.)</p> <h2>Clean Output with f-Strings</h2> <p>An <!> (a string with an <code>f</code> right
  before the opening quote) lets you drop variables straight inside curly braces without clumsy <code>+</code> gluing:</p> <!> <!> <h2>Comments, Docstrings, and Running Scripts</h2> <ul><li>Lines starting with <code>#</code> are <strong>comments</strong> for human readers—Python skips
    them. Use comments to explain <em>why</em>, not to restate obvious syntax.</li> <li>A triple-quoted string (<code>"""..."""</code>) at the top of a file is a <strong>module docstring</strong>. Use it like a cover label: script title, author, purpose,
    and your reminder: <em>"For authorized isolated lab use only."</em></li> <li>Save scripts ending in <strong><code>.py</code></strong> and run them from the folder where they
    live using:</li></ul> <!> <h2>Start a Clean Local Folder &amp; <code>.gitignore</code> Habit</h2> <p>Create one dedicated workspace folder inside your Kali VM so eight weeks of tools stay tidy—and
  add a tiny <code>.gitignore</code> file right away so you never accidentally upload raw lab logs
  or test tokens to a public repository later:</p> <!> <p><em>(Note: <code>ls -la</code> reveals hidden files starting with a dot, like <code>.gitignore</code>.)</em></p>`,1);function g(k){var u=h(),g=i(a(u),8);t(g,{lang:`python`,caption:`First Python output`,code:`print("Authorized lab session ready.")`});var _=i(g,8);t(_,{lang:`python`,caption:`Assigning labeled variables`,code:`tester_name = "Jordan"
target_ip = "192.0.2.10"
target_port = 22
timeout_seconds = 1.5
authorization_signed = True`});var v=i(_,4);c(v,{kind:`mistake`,title:`Assignment (=) vs. Equality (==)`,children:(e,s)=>{var r=d();D(e,r)},$$slots:{default:!0}});var y=i(v,4),b=i(s(y));l(b,{id:`data_types`,children:(e,s)=>{var r=f();D(e,r)},$$slots:{default:!0}}),r(),e(y);var x=i(y,6);t(x,{lang:`python`,caption:`Inspecting scalar types with type(...).__name__`,code:`print(type(target_ip).__name__)             # str
print(type(target_port).__name__)           # int
print(type(timeout_seconds).__name__)       # float
print(type(authorization_signed).__name__)  # bool`});var S=i(x,6);t(S,{lang:`python`,caption:`Reading and trimming text input`,code:`target_ip = input("Authorized target IP: ").strip()`});var C=i(S,4);c(C,{kind:`mistake`,title:`The #1 Beginner Python Surprise`,children:(e,s)=>{var r=p();D(e,r)},$$slots:{default:!0}});var w=i(C,4);t(w,{lang:`python`,caption:`String concatenation vs. integer addition`,code:`raw_port = "443"
print(raw_port + "1")     # "4431" (glues text together — WRONG for math!)

port = int(raw_port)
print(port + 1)           # 444 (adds numbers — RIGHT!)`});var T=i(w,6),E=i(s(T));l(E,{id:`f_string`,children:(e,s)=>{var r=m();D(e,r)},$$slots:{default:!0}}),r(5),e(T);var n=i(T,2);t(n,{lang:`python`,caption:`Formatting output with an f-string`,code:`tester = "Jordan"
target = "192.0.2.10"
port = 22
print(f"Tester {tester} is checking {target} on TCP port {port}.")`});var O=i(n,2);t(O,{lang:`text`,caption:`Output`,code:`Tester Jordan is checking 192.0.2.10 on TCP port 22.`,copyable:!1});var o=i(O,6);t(o,{lang:`bash`,caption:`Running a Python script from the terminal`,code:`python3 my_script.py`});var A=i(o,6);t(A,{lang:`bash`,caption:`Creating ~/csc211/week01 and a starter .gitignore`,code:`mkdir -p ~/csc211/week01
cd ~/csc211
printf "*.log\\n*.csv\\n*.env\\n__pycache__/\\n" > .gitignore
ls -la`}),r(2),D(k,u)}export{g as default,u as pageConfig};