import{$ as e,A as t,H as n,M as r,W as i}from"./index-C-j-01kb.js";import"./legacy-D0cOqPFY.js";import{t as a}from"./MultipleChoice-3e318QRF.js";import{t as o}from"./Signal-CT9iOa18.js";import{t as s}from"./Terminal-DQbugcYL.js";var c={title:`A Safe Script`},l=r(`<p>A colleague adds the line <code>qm disk resize "$vmid" scsi0 +10G</code> after the <code>qm set</code> line. Find two problems with this change on Proxmox VE 9.2.</p> <details class="answer"><summary>Show the answer</summary> <p>First, the change is not idempotent. Every run adds another 10 GB. A fixed total such as <code>50G</code> states the wanted value instead.</p> <p>Second, the resize command can return success after a failure in 9.2, so <code>set -e</code> does not stop the script. Read the size back with <code>qm config "$vmid" | grep scsi0</code> and compare it.</p></details>`,1),u=r(`<p>The output of <code>qm list</code> is a table for people. Its headings can change with an update, and a script that cuts out the third column then fails. Read values from <code>pvesh</code> with <code>--output-format json</code>.</p>`),d=r(`<h1>A Safe Script</h1> <p>A <strong>script</strong> is a file of commands that the shell runs in order. The script on this page creates VM 110 from template 9000, starts it, and waits until it is ready. It stops at an error, and it is safe to run a second time. The template must contain the QEMU guest agent, and the agent option must be on.</p> <h2>Part 1: Stop at the First Error</h2> <p>By default, Bash continues after a command fails. A failed clone would then be followed by commands for a VM that does not exist. The second line of the script changes this.</p> <!> <ul><li>The option <code>-e</code> stops the script when a command fails.</li> <li>The option <code>-u</code> stops it when a variable has no value, for example after a typing error in a name.</li> <li>The option <code>-o pipefail</code> reports a failure in any part of a chain of commands.</li></ul> <p>The last line checks that <code>jq</code> is installed. It sends the message to the error output and exits with a nonzero status, which tells the caller that the script failed.</p> <h2>Part 2: Check Before You Create</h2> <p>A script that is <strong>idempotent</strong> can run repeatedly with the same final result. This part asks the cluster whether the number 110 is in use before it clones the template.</p> <!> <p>The first line reads the guests of all nodes, because a VMID is unique in the whole cluster. The <code>qm set</code> command states the wanted values. A repeated run sets the same values again and changes nothing.</p> <h2>Part 3: Wait With a Limit</h2> <p>A successful start means that the VM process runs. The loop asks the guest agent every two seconds whether the operating system has started. It gives up after 60 attempts, so the script cannot hang forever.</p> <!> <!> <!> <!>`,1);function f(r){var c=d(),f=i(n(c),8);s(f,{label:`create-web1.sh, part 1`,code:`
#!/usr/bin/env bash
set -euo pipefail

template=9000
vmid=110
name=web1

command -v jq >/dev/null || { echo "jq is not installed" >&2; exit 1; }
`,mark:[2]});var p=i(f,10);s(p,{label:`create-web1.sh, part 2`,code:`
guests=$(pvesh get /cluster/resources --type vm --output-format json)

if jq -e --argjson id "$vmid" 'any(.[]; .vmid == $id)' <<<"$guests" >/dev/null; then
  echo "VM $vmid already exists, skipping the clone"
else
  qm clone "$template" "$vmid" --name "$name" --full 1
fi

qm set "$vmid" --memory 4096 --cores 2
`,mark:[1,3]});var m=i(p,8);s(m,{label:`create-web1.sh, part 3`,code:`
if [[ "$(qm status "$vmid")" != "status: running" ]]; then
  qm start "$vmid"
fi

for _ in {1..60}; do
  if qm guest cmd "$vmid" ping >/dev/null 2>&1; then
    echo "VM $vmid is ready"
    exit 0
  fi
  sleep 2
done

echo "the guest agent did not answer" >&2
exit 1
`,mark:[5,6]});var h=i(m,2);o(h,{kind:`try`,title:`Adding a Larger Disk`,children:(n,r)=>{var i=l();e(2),t(n,i)},$$slots:{default:!0}});var g=i(h,2);o(g,{kind:`mistake`,title:`Reading Columns From qm list`,children:(e,n)=>{var r=u();t(e,r)},$$slots:{default:!0}});var _=i(g,2);a(_,{id:`p_script`,question:`The script runs a second time while VM 110 exists and is running. What happens at the clone step?`,options:[`The script deletes VM 110 and clones it again`,`The clone fails and set -e stops the script`,`The script clones the template to the next free number`,`The script prints a message and skips the clone`],correct:3,optionFeedback:[`No command in the script deletes a VM.`,`The clone command does not run, because the test finds VM 110 in the list of guests.`,`The number is fixed in the variable vmid. The script never searches for another one.`,`Correct. The test finds 110 in the cluster, so the script continues with the settings.`]}),t(r,c)}export{f as default,c as pageConfig};