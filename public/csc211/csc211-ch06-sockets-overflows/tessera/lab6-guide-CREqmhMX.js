import{$ as e,A as c,H as n,N as r,O as i,V as a,W as o,et as s}from"./index-Cwx7x6_a.js";import"./legacy-BLnL0DMC.js";import{t}from"./Callout-B5LRUz65.js";import{t as l}from"./CodeBlock-DJNBgg1I.js";import{t as u}from"./Term-C-eoAucA.js";var d={title:`Gate B Lab 6 Guide`},f=c(`<h2>5-Min Defender's View (Required Reflection)</h2> <p>Add your concise written response directly to your Lab 6 submission:</p> <blockquote><p><em>How do target logs show a TCP connect scan, and why does <code>fgets</code> fix what a
        stack canary only detects?</em></p></blockquote>`,1),p=c(`<h1>Gate B Lab 6: Single-Port Probe &amp; Boundary Tester</h1> <p>Open <code>labs/week06/README.md</code> in your lab workspace and complete both checkpoints below.</p> <h2>Part A (Thu/Fri Soft Checkpoint)</h2> <ol><li>Complete <code>test_tcp_port()</code> in <code>starter_lab06.py</code>.</li> <li>Run it against open, closed, and filtered ports on your authorized lab targets; verify one
    probe with <!> to confirm wire-level flags
    (<code>[S]</code>, <code>[S.]</code>, <code>[.]</code>, <code>[F.]</code>, or <code>[R.]</code>).</li> <li>Run read-only <code>ssl_demo.py</code> against an authorized lab HTTPS endpoint if available
    (remember: a self-signed certificate raises <code>ssl.SSLCertVerificationError</code>!).</li></ol> <h2>Part B (Sunday — CCL Buffer Overflows)</h2> <ol><li>Run <strong><code>make all</code></strong> to build <code>demo_vuln</code>, <code>demo_canary</code>, and <code>demo_fixed</code>.</li> <li>Finish <code>describe_returncode()</code> in <code>starter_lab06.py</code> and run your
    boundary sweep across all three binaries (lengths <code>4, 15, 16, 20, 32, 64</code>).</li> <li>Inspect <!>: <code>readelf -l ./demo_fixed | grep -E "GNU_STACK|RELRO"</code>.</li> <li>Clean compiled binaries when done if desired: <code>make clean</code>.</li></ol> <!> <h2>Reference: <code>labs/week06/starter_lab06.py</code></h2> <!> <h2>Self-Check with <code>verify_lab06.py</code></h2> <p>Run <strong><code>python3 verify_lab06.py</code></strong> before submitting. The checker safely
  spawns a harmless temporary <code>127.0.0.1</code> ephemeral loopback listener to verify:</p> <ul><li><code>test_tcp_port()</code> returns <code>"OPEN"</code> while the listener is open.</li> <li><code>test_tcp_port()</code> returns <code>"CLOSED"</code> once the listener closes (<code>RST</code>).</li> <li><code>describe_returncode()</code> translates <code>0</code> (<code>"OK (exit 0)"</code>), <code>-6</code> (<code>SIGABRT</code>), <code>-11</code> (<code>SIGSEGV</code>), and <code>1</code> (<code>"EXIT (1)"</code>).</li></ul> <!>`,1);function m(c){var d=p(),m=o(n(d),6),h=o(a(m),2),g=o(a(h));u(g,{id:`tcpdump`,children:(c,n)=>{e();var a=r(`tcpdump`);i(c,a)},$$slots:{default:!0}}),e(11),s(h),e(2),s(m);var _=o(m,4),v=o(a(_),4),y=o(a(v));u(y,{id:`nx_aslr_pie_relro`,children:(c,n)=>{e();var a=r(`NX/DEP and RELRO mitigations`);i(c,a)},$$slots:{default:!0}}),e(3),s(v),e(2),s(_);var b=o(_,2);l(b,{code:`# Part B: Compile all 3 local C teaching binaries
make all

# Inspect binary mitigations on the patched build
readelf -l ./demo_fixed | grep -E "GNU_STACK|RELRO"

# Run automated self-checker (safe temporary 127.0.0.1 listener)
python3 verify_lab06.py

# Optional cleanup after submission
make clean`,lang:`bash`,caption:`Lab 6 Part B build, inspection, and verification commands`});var x=o(b,4);l(x,{code:`"""
CSC 211 — Lab 06: Single-Port TCP Tester & Buffer-Overflow Boundary Helper
Author : <Your Name>
Date   : <YYYY-MM-DD>
Purpose: Map RFC 9293 TCP connect outcomes to PEP 3151 exceptions and decode
         POSIX negative return codes from local boundary testing (no shellcode).
"""
from pathlib import Path
import signal
import socket
import subprocess


def test_tcp_port(host: str, port: int, timeout: float = 1.0) -> str:
    """Attempt one TCP connect probe; return 'OPEN', 'CLOSED', 'FILTERED', 'DNS_ERROR', or 'ERROR'."""
    # TODO 1: Create fresh AF_INET/SOCK_STREAM socket inside \`with\`, settimeout(timeout),
    # connect((host, port)), and catch specific exceptions BEFORE OSError.
    return "ERROR"


def describe_returncode(rc: int) -> str:
    """Translate POSIX exit/signal return code into readable status text."""
    # TODO 2:
    #   rc == 0 -> "OK (exit 0)"
    #   rc < 0  -> f"CRASH ({signal.Signals(-rc).name}, rc={rc})" (guard ValueError)
    #   else    -> f"EXIT ({rc})"
    return "UNKNOWN"


def run_boundary_sweep(binary_path: Path, lengths: list[int]) -> None:
    if not binary_path.is_file():
        print(f"[INFO] Binary not compiled yet: {binary_path} (run \`make all\`)")
        return
    print(f"=== Boundary Sweep: {binary_path.name} ===")
    for length in lengths:
        res = subprocess.run(
            [str(binary_path.resolve())],
            input=b"A" * length + b"\\n",
            capture_output=True,
            timeout=2.0,
        )
        out = res.stdout.decode("utf-8", errors="replace").strip()
        print(f"  len={length:<3} {describe_returncode(res.returncode):<24} {out[:40]}")


if __name__ == "__main__":
    for name in ("demo_vuln", "demo_canary", "demo_fixed"):
        run_boundary_sweep(Path(__file__).resolve().parent / name, [4, 15, 16, 20, 32, 64])`,lang:`python`,caption:`labs/week06/starter_lab06.py — TODO 1 and TODO 2`});var S=o(x,8);t(S,{type:`tip`,children:(c,n)=>{var r=f();e(4),i(c,r)},$$slots:{default:!0}}),i(c,d)}export{m as default,d as pageConfig};