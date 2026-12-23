import { ios, leaseShell } from './shells.js';

export const DOMAINS = { 1: 'Networking concepts', 2: 'Network implementation', 3: 'Network operations', 4: 'Network security', 5: 'Network troubleshooting' };
export const WEIGHTS = { 1: 23, 2: 20, 3: 19, 4: 14, 5: 24 };

const sel = (id, label, options, answer, start) => ({ id, label, kind: 'select', options, answer, start });
const txt = (id, label, answer, start = '', accept) => ({ id, label, kind: 'text', answer, start, accept });
const tog = (id, label, start, answer) => ({ id, label, kind: 'toggle', start, answer });
const cell = (id, options, answer) => ({ id, kind: 'select', options, answer });
const tcell = (id, answer) => ({ id, kind: 'text', answer });
const table = (head, rows) => `<table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
// One-column matching worksheet: rows are [prompt, answer].
const pick = (id, title, head, options, rows) => ({ type: 'grid', id, title, head, rows: rows.map(([q, a], i) => [q, cell(id + (i + 1), options, a)]) });
// Network diagram. nodes: { id: [x, y, title, subtitle, hub] }, links: [from, to, label, label near from, label near to]
function topo(label, w, h, nodes, links) {
  const W = 134, H = 46, edge = (a, b) => { const x = Math.abs(b[0] - a[0]), y = Math.abs(b[1] - a[1]); return Math.min(W / 2 / x, H / 2 / y) + 27 / Math.hypot(x, y); };
  const at = (a, b, k) => `x="${Math.round(a[0] + (b[0] - a[0]) * k)}" y="${Math.round(a[1] + (b[1] - a[1]) * k) + 4}"`;
  return `<svg class="topo" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">${links.map(([a, b]) => `<line x1="${nodes[a][0]}" y1="${nodes[a][1]}" x2="${nodes[b][0]}" y2="${nodes[b][1]}"/>`).join('')}${links.map(([a, b, m, p, q]) => [[m, .5], [p, edge(nodes[a], nodes[b])], [q, 1 - edge(nodes[a], nodes[b])]].filter(x => x[0]).map(([t, k]) => `<text class="l" ${at(nodes[a], nodes[b], k)}>${t}</text>`).join('')).join('')}${Object.values(nodes).map(([x, y, t, s, hub]) => `<g${hub ? ' class="hub"' : ''}><rect x="${x - W / 2}" y="${y - H / 2}" width="${W}" height="${H}"/><text class="t" x="${x}" y="${y + (s ? -3 : 5)}">${t}</text>${s ? `<text x="${x}" y="${y + 14}">${s}</text>` : ''}</g>`).join('')}</svg>`;
}

const ACT = ['Allow', 'Deny'];
const LAYERS = ['1. Physical', '2. Data link', '3. Network', '4. Transport', '5. Session', '6. Presentation', '7. Application'];
const has = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- Command-line devices ---------- */
const SW2 = ios({ host: 'SW2', kind: 'switch', vlans: { 99: 'NATIVE' }, ifs: { 'Fa0/1': { desc: 'Printer' }, 'Fa0/5': { desc: 'Sales desk 5' }, 'Fa0/6': { link: false }, 'Gi0/1': { desc: 'Uplink to SW1' } } });
const R1 = ios({ host: 'R1', kind: 'router', ifs: { 'Gi0/0': { desc: 'Trunk to SW1', shut: true }, 'Gi0/1': { desc: 'Internet provider', ip: '203.0.113.2', mask: '255.255.255.252' } }, hosts: { '203.0.113.1': '', '10.50.20.10': '', '10.50.30.10': '', '192.0.2.80': '203.0.113.1' } });
const SW3 = ios({ host: 'SW3', kind: 'switch', vlans: { 20: 'STAFF', 999: 'PARKING' }, ifs: { 'Fa0/1': { desc: 'Reception PC', vlan: 20 }, 'Fa0/2': { link: false }, 'Fa0/3': { link: false }, 'Fa0/4': { link: false }, 'Gi0/1': { desc: 'Uplink to SW1', mode: 'trunk' } } });
const SW4 = ios({
  host: 'SW4', kind: 'switch', vlans: { 20: 'STAFF' }, ifs: {
    'Fa0/1': { desc: 'Office PC', mode: 'access', vlan: 20 }, 'Fa0/2': { desc: 'HVAC controller', mode: 'access', vlan: 20, peer: { speed: 100 }, late: 2890, coll: 3121 },
    'Fa0/3': { desc: 'Training desk', mode: 'access', vlan: 20, err: true, guard: true }, 'Fa0/4': { desc: 'New printer', mode: 'access', vlan: 20, shut: true },
    'Fa0/5': { desc: 'Warehouse PC', mode: 'access', vlan: 20, crc: 48211 }, 'Fa0/6': { desc: 'Access point', mode: 'access', vlan: 20, link: false }
  },
  power: 'Available: 60.0 W   Used: 46.2 W   Remaining: 13.8 W\n\nPort   Admin  Oper          Power(W)  Device     Class\nFa0/1  auto   off           0.0       n/a        n/a\nFa0/7  auto   on            15.4      Camera     3\nFa0/8  auto   on            15.4      Camera     3\nFa0/9  auto   on            15.4      Camera     3\nFa0/6  auto   power-deny    0.0       AP         4 (30.0 W)'
});
const EDGE = ios({ host: 'EDGE', kind: 'router', ifs: { 'Gi0/0': { desc: 'Headquarters LAN', ip: '10.30.1.1', mask: '255.255.255.0' }, 'Gi0/1': { desc: 'Link to branch router', ip: '10.255.0.1', mask: '255.255.255.252' }, 'Gi0/2': { desc: 'Internet provider', ip: '198.51.100.2', mask: '255.255.255.252' } }, routes: [['0.0.0.0', '0.0.0.0', '198.51.100.1'], ['10.80.4.0', '255.255.255.0', '10.255.0.2']], hosts: { '10.30.1.50': '', '10.255.0.2': '', '198.51.100.1': '', '10.80.4.20': '10.255.0.2', '10.80.5.20': '10.255.0.2', '192.0.2.80': '198.51.100.1' } });

export const SIMS = [
/* ================= 1. Networking concepts ================= */
{
  id: 'packet-capture', d: 1, obj: '1.1, 1.4', min: 7, title: 'Decode a packet capture by OSI layer',
  brief: '<p>A technician captured traffic from a computer at 10.30.5.41 while the user opened <code>https://www.northgate.example</code>. The subnet mask is 255.255.255.0.</p><p>Use the capture to match each fact to its OSI layer and each conversation to its protocol.</p>',
  evidence: [
    { tab: 'Frame 212', html: table(['Field', 'Value'], [['Source MAC address', '00-53-00-1A-2B-3C'], ['Destination MAC address', '00-53-00-AA-10-01'], ['Source IP address', '10.30.5.41'], ['Destination IP address', '192.0.2.80'], ['TTL', '128'], ['Source port', 'TCP 51514'], ['Destination port', 'TCP 443'], ['Flags', 'SYN']]) },
    { tab: 'Conversations', html: table(['Conversation', 'Destination', 'Port'], [['A', '10.30.10.10', 'UDP 53'], ['B', '10.30.10.15', 'UDP 123'], ['C', '255.255.255.255', 'UDP 67'], ['D', '10.30.10.20', 'TCP 445'], ['E', '10.30.10.30', 'UDP 514'], ['F', '10.30.10.40', 'TCP 3389']]) }],
  tasks: [
    pick('a', 'OSI layers', ['Fact', 'Layer'], LAYERS, [['The frame has the destination address 00-53-00-AA-10-01.', '2. Data link'], ['The TTL value is 128.', '3. Network'], ['The source port is 51514.', '4. Transport'], ['Voltage changes on the copper pairs carry the bits.', '1. Physical'], ['The browser sends an HTTP GET request.', '7. Application'], ['The page data is encrypted and converted to a common format.', '6. Presentation']]),
    pick('b', 'Protocols', ['Conversation', 'Protocol'], ['DHCP', 'DNS', 'LDAP', 'NTP', 'RDP', 'SIP', 'SMB', 'SNMP', 'Syslog'], [['A', 'DNS'], ['B', 'NTP'], ['C', 'DHCP'], ['D', 'SMB'], ['E', 'Syslog'], ['F', 'RDP']]),
    { type: 'form', id: 'f', title: 'Frame 212 analysis', fields: [
      sel('mac', 'Device that owns the destination MAC address', ['The DNS server', 'The web server at 192.0.2.80', 'The default gateway', 'The DHCP server'], 'The default gateway'),
      sel('syn', 'Purpose of the frame', ['Open a TCP connection', 'Close a TCP connection', 'Resolve a host name', 'Acknowledge received data'], 'Open a TCP connection'),
      sel('pdu', 'Name of the data unit at the transport layer', ['Bit', 'Frame', 'Packet', 'Segment'], 'Segment')] }],
  why: ['MAC addresses belong to layer 2, IP addresses and TTL to layer 3, and port numbers to layer 4.', 'The web server is on another network, so the computer addresses the frame to its default gateway. The IP packet inside still carries the address of the web server.', 'A TCP connection starts with a SYN segment. The server replies with SYN-ACK, and the client completes the handshake with ACK.', 'A client without an address sends DHCP messages to the broadcast address at UDP 67.', 'LDAP uses TCP 389, SIP uses ports 5060 and 5061, and SNMP uses UDP 161 and 162. None of them appear in the capture.']
},
{
  id: 'appliances', d: 1, obj: '1.2', min: 6, title: 'Select a network appliance for each requirement',
  brief: '<p>A regional hospital is planning a network upgrade. Select the appliance that meets each requirement. Then select the function that explains each result.</p><p>One appliance in the list is not needed.</p>',
  tasks: [
    pick('a', 'Appliance worksheet', ['Requirement', 'Appliance'], ['Firewall', 'Intrusion detection system', 'Intrusion prevention system', 'Layer 3 switch', 'Load balancer', 'Network-attached storage', 'Proxy server', 'Storage area network', 'Wireless access point', 'Wireless controller'], [
      ['Distribute web requests across four servers and stop sending requests to a server that fails its health check.', 'Load balancer'],
      ['Examine a copy of the traffic and send an alert about an exploit. The device must never delay or block traffic.', 'Intrusion detection system'],
      ['Sit in the path of the traffic and drop packets that match an exploit signature.', 'Intrusion prevention system'],
      ['Give database servers block-level storage over a dedicated Fibre Channel network.', 'Storage area network'],
      ['Give a small clinic shared folders over SMB from one device on the LAN.', 'Network-attached storage'],
      ['Request web pages on behalf of users, cache them, and filter them by category.', 'Proxy server'],
      ['Apply the same SSID, channel, and security settings to 60 access points.', 'Wireless controller'],
      ['Route traffic between 12 VLANs at hardware speed inside one building.', 'Layer 3 switch'],
      ['Track the state of each connection and block inbound traffic that no rule allows.', 'Firewall']]),
    pick('b', 'Network functions', ['Result', 'Function'], ['Content delivery network', 'Quality of service', 'Time to live', 'Virtual private network'], [
      ['Voice packets leave a congested interface before file transfers do.', 'Quality of service'], ['Visitors in Singapore receive images from a cache in Singapore. The origin server is in Ohio.', 'Content delivery network'], ['A packet that is caught in a routing loop is discarded after a limited number of hops.', 'Time to live'], ['A nurse at home reaches internal servers through an encrypted tunnel.', 'Virtual private network']])],
  why: ['An intrusion detection system reads a copy of the traffic and sends alerts. An intrusion prevention system is in the path, so it can drop packets.', 'A storage area network presents blocks, which a server formats as a local disk. Network-attached storage presents files and folders.', 'A Layer 3 switch routes between VLANs in hardware, which suits heavy traffic inside a building.', 'Each router reduces the TTL by one. A router discards the packet when the value reaches zero.', 'A wireless access point connects wireless clients. The requirement for 60 access points is central management, which the controller provides.']
},
{
  id: 'cloud-network', d: 1, obj: '1.3', min: 8, title: 'Connect a clinic to a cloud virtual network',
  brief: '<p>A clinic is moving its scheduling application to a virtual private cloud (VPC). The patient record system stays in the server room at headquarters.</p><ul><li>Patients reach the load balancer from the internet through HTTPS.</li><li>Application servers accept connections only from the load balancer.</li><li>The database accepts connections only from the application servers.</li><li>Application servers download updates but accept no connections from the internet.</li></ul>',
  evidence: [{ tab: 'VPC design', html: topo('Internet connects to the load balancer in the public subnet, which connects to the application servers and then to the database.', 640, 190, { i: [80, 50, 'Internet'], l: [240, 50, 'Load balancer', 'Public subnet', 1], a: [400, 50, 'App servers', 'Private subnet'], b: [560, 50, 'Database', 'Private subnet'], h: [400, 145, 'Headquarters', 'Record system'] }, [['i', 'l'], ['l', 'a'], ['a', 'b'], ['a', 'h']]) }, { tab: 'Service ports', html: table(['Service', 'Listens on'], [['Load balancer', 'TCP 443'], ['Scheduling application', 'TCP 8443'], ['Microsoft SQL Server database', 'TCP 1433']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Cloud connectivity', fields: [
      sel('igw', 'Gateway that lets patients reach the load balancer', ['NAT gateway', 'Internet gateway', 'VPN gateway'], 'Internet gateway'),
      sel('nat', 'Gateway for updates to the application servers', ['Internet gateway', 'VPN gateway', 'NAT gateway'], 'NAT gateway'),
      sel('dc', 'Headquarters link with consistent latency that avoids the public internet', ['Dedicated private connection', 'Site-to-site VPN', 'Client-to-site VPN', 'Peer-to-peer link'], 'Dedicated private connection'),
      sel('vpn', 'Encrypted link for a small branch over its existing internet service', ['Dedicated private connection', 'Internet gateway', 'NAT gateway', 'Site-to-site VPN'], 'Site-to-site VPN'),
      sel('dep', 'Deployment model of the finished design', ['Community', 'Hybrid', 'Private', 'Public'], 'Hybrid')] },
    { type: 'grid', id: 'g', title: 'Inbound security group rules', head: ['Protected resource', 'Allowed source', 'Port'], rows: (() => { const s = ['Any', 'Application servers', 'Database', 'Load balancer'], p = ['TCP 22', 'TCP 443', 'TCP 1433', 'TCP 3389', 'TCP 8443']; return [['Load balancer', cell('r1s', s, 'Any'), cell('r1p', p, 'TCP 443')], ['Application servers', cell('r2s', s, 'Load balancer'), cell('r2p', p, 'TCP 8443')], ['Database', cell('r3s', s, 'Application servers'), cell('r3p', p, 'TCP 1433')]]; })() },
    pick('m', 'Cloud terms', ['Description', 'Term'], ['Elasticity', 'IaaS', 'Multitenancy', 'PaaS', 'SaaS'], [['Staff use a mail application that the provider operates completely.', 'SaaS'], ['The clinic installs and patches the operating system on a rented virtual machine.', 'IaaS'], ['Developers upload code, and the provider manages the operating system and runtime.', 'PaaS'], ['Servers are added at 08:00 and removed at 18:00 as demand changes.', 'Elasticity'], ['Several customers share the same physical hosts in isolation.', 'Multitenancy']])],
  why: ['An internet gateway supports connections in both directions. A NAT gateway supports only connections that start inside the private subnet.', 'A dedicated private connection has predictable latency because it does not cross the public internet. A VPN costs less and uses the existing internet service.', 'The design is hybrid because it joins on-premises systems to a public cloud.', 'Each security group accepts traffic only from the tier in front of it. A patient cannot open a connection to the database.', 'In IaaS the customer manages the operating system. In PaaS the customer manages code and data. In SaaS the provider manages the application.']
},
{
  id: 'cabling-plan', d: 1, obj: '1.5', min: 7, title: 'Choose cables and transceivers for a campus',
  brief: '<p>Select the cable and the connector or transceiver for each link. All switch uplinks have SFP+ slots and run at 10 Gbps. Select the lowest-cost option that meets the distance.</p>',
  evidence: [{ tab: 'Campus diagram', html: topo('The main switch connects to a server, a floor switch, and a remote building. The floor switch connects to an access point. A separate link joins the provider outlet to the cable modem.', 660, 280, { s: [90, 45, 'Server', 'Same rack'], m: [330, 45, 'Main switch', 'Building 1', 1], r: [570, 45, 'Remote switch', 'Building 9'], f: [330, 235, 'Floor switch', 'Building 1'], a: [570, 235, 'Access point', 'Above ceiling'], o: [90, 135, 'Wall outlet', 'Cable television'], c: [90, 235, 'Cable modem', 'Building 1'] }, [['s', 'm', 'A: 2 m'], ['m', 'r', 'B: 6 km'], ['m', 'f', 'C: 240 m'], ['f', 'a', 'D: 85 m'], ['o', 'c', 'E']]) },
    { tab: 'Link notes', html: table(['Link', 'Note'], [['A', 'Server to switch in the same rack'], ['B', 'Between buildings, underground conduit'], ['C', 'Between floors, inside the building'], ['D', '10GBASE-T with PoE. The space above the ceiling returns air to the ventilation system.'], ['E', 'Wall outlet of the cable television provider to the cable modem']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Link worksheet', head: ['Link', 'Cable', 'Connector or transceiver'], rows: (() => {
      const c = ['Cat 5e, riser jacket', 'Cat 6a, plenum jacket', 'Multimode fiber (OM4)', 'RG-6 coaxial', 'Single-mode fiber (OS2)', 'Twinaxial direct attach'], e = ['10GBASE-LR with LC connectors', '10GBASE-SR with LC connectors', 'F-type', 'RJ11', 'RJ45', 'SFP+ ends that are part of the cable'];
      return [['A', 'Twinaxial direct attach', 'SFP+ ends that are part of the cable'], ['B', 'Single-mode fiber (OS2)', '10GBASE-LR with LC connectors'], ['C', 'Multimode fiber (OM4)', '10GBASE-SR with LC connectors'], ['D', 'Cat 6a, plenum jacket', 'RJ45'], ['E', 'RG-6 coaxial', 'F-type']].map(([l, x, y]) => [l, cell('c' + l, c, x), cell('e' + l, e, y)]);
    })() },
    { type: 'form', id: 'f', title: 'Installer questions', fields: [
      sel('pl', 'Reason that link D requires a plenum jacket', ['It blocks electromagnetic interference', 'It produces less smoke and flame', 'It extends the maximum distance', 'It carries more PoE current'], 'It produces less smoke and flame'),
      sel('mis', 'Result of an SR transceiver at one end and an LR transceiver at the other', ['The link runs at 1 Gbps', 'The link runs at half duplex', 'The link stays down', 'The link works normally'], 'The link stays down'),
      sel('mpo', 'Connector that joins 12 fibers in one plug', ['MPO', 'LC', 'SC', 'ST'], 'MPO')] }],
  why: ['A direct attach cable is the lowest-cost 10 Gbps option for a few meters inside a rack.', '10GBASE-LR reaches 10 km over single-mode fiber. 10GBASE-SR reaches 400 m over OM4 multimode fiber.', 'Cat 6a supports 10 Gbps at 100 m. Cat 5e is rated for 1 Gbps at that distance.', 'Air that passes above the ceiling circulates through the building, so the fire code requires a plenum jacket there.', 'SR transmits at 850 nm and LR transmits at 1310 nm. Both ends of a link must use the same wavelength and fiber type.']
},
{
  id: 'topologies', d: 1, obj: '1.6', min: 6, title: 'Identify network topologies and traffic flows',
  brief: '<p>A company acquired three networks. Use the diagrams to identify each design, and then answer the planning questions.</p>',
  evidence: [
    { tab: 'Network A', html: topo('One core switch connects to two distribution switches. Each distribution switch connects to two access switches.', 640, 250, { c: [320, 35, 'Core', '', 1], d: [180, 120, 'Distribution 1'], e: [460, 120, 'Distribution 2'], a: [90, 210, 'Access 1'], b: [250, 210, 'Access 2'], f: [400, 210, 'Access 3'], g: [550, 210, 'Access 4'] }, [['c', 'd'], ['c', 'e'], ['d', 'a'], ['d', 'b'], ['e', 'f'], ['e', 'g']]) },
    { tab: 'Network B', html: topo('Two upper switches each connect to all four lower switches. Servers connect to the lower switches.', 640, 180, { x: [220, 35, 'Switch 1', '', 1], y: [420, 35, 'Switch 2', '', 1], a: [80, 145, 'Switch 3'], b: [240, 145, 'Switch 4'], c: [400, 145, 'Switch 5'], d: [560, 145, 'Switch 6'] }, ['a', 'b', 'c', 'd'].flatMap(k => [['x', k], ['y', k]])) + '<p>Servers connect to switches 3, 4, 5, and 6.</p>' },
    { tab: 'Network C', html: topo('Four branch offices connect to headquarters. No branch connects to another branch.', 640, 210, { h: [320, 105, 'Headquarters', '', 1], a: [90, 35, 'Branch 1'], b: [550, 35, 'Branch 2'], c: [90, 175, 'Branch 3'], d: [550, 175, 'Branch 4'] }, [['h', 'a'], ['h', 'b'], ['h', 'c'], ['h', 'd']]) }],
  tasks: [
    pick('a', 'Topology names', ['Network', 'Topology'], ['Collapsed core', 'Full mesh', 'Hub and spoke', 'Point to point', 'Spine and leaf', 'Three-tier hierarchical'], [['Network A', 'Three-tier hierarchical'], ['Network B', 'Spine and leaf'], ['Network C', 'Hub and spoke'], ['A small campus where one pair of switches does the work of the core and distribution layers', 'Collapsed core'], ['Every office has a direct link to every other office', 'Full mesh']]),
    { type: 'form', id: 'f', title: 'Planning questions', fields: [
      txt('mesh', 'Links required for a full mesh of 6 sites', '15'),
      txt('hops', 'Switches that traffic crosses in Network B between a server on switch 3 and a server on switch 6', '3', '', ['three']),
      txt('hub', 'New links required to add one branch to Network C', '1', '', ['one']),
      sel('ew', 'Traffic between a web server and a database server in Network B', ['North-south', 'East-west'], 'East-west'),
      sel('ns', 'Traffic between a customer on the internet and the web server', ['North-south', 'East-west'], 'North-south')] }],
  why: ['In a spine and leaf design, every leaf switch connects to every spine switch. Traffic between two leaves always crosses three switches: a leaf, a spine, and a leaf.', 'A full mesh of n sites requires n(n-1)/2 links. Six sites require 6 x 5 / 2 = 15 links.', 'A hub and spoke design adds one link for each branch, but traffic between branches must cross headquarters.', 'East-west traffic stays inside the data center. North-south traffic enters or leaves it.']
},
{
  id: 'vlsm', d: 1, obj: '1.7', min: 10, title: 'Divide a network with variable-length subnets',
  brief: '<p>A school received the network 172.20.8.0/22. Create one subnet for each group in the table.</p><ul><li>Give each group the smallest subnet that holds its hosts.</li><li>Assign the subnets in the order of the table.</li><li>Start each subnet at the first available address and leave no gaps.</li></ul>',
  evidence: [{ tab: 'Host counts', html: table(['Group', 'Hosts'], [['Students', '400'], ['Staff', '180'], ['Voice', '90'], ['Servers', '25'], ['WAN link', '2']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Subnet plan', head: ['Group', 'Prefix', 'Network address', 'Last usable address'], rows: [['Students', '/23', '172.20.8.0', '172.20.9.254'], ['Staff', '/24', '172.20.10.0', '172.20.10.254'], ['Voice', '/25', '172.20.11.0', '172.20.11.126'], ['Servers', '/27', '172.20.11.128', '172.20.11.158'], ['WAN link', '/30', '172.20.11.160', '172.20.11.162']].map(([n, p, a, l], i) => [n, cell('p' + i, ['/22', '/23', '/24', '/25', '/26', '/27', '/28', '/29', '/30'], p), tcell('n' + i, a), tcell('l' + i, l)]) },
    { type: 'form', id: 'f', title: 'Addressing questions', fields: [
      txt('mask', 'Subnet mask of the Voice subnet', '255.255.255.128'), txt('bc', 'Broadcast address of the Students subnet', '172.20.9.255'),
      sel('cls', 'Address class of 172.20.8.0', ['Class A', 'Class B', 'Class C', 'Class D'], 'Class B'),
      sel('rfc', 'Address range that contains 172.20.8.0', ['APIPA', 'Loopback', 'Public', 'RFC 1918 private'], 'RFC 1918 private')] }],
  why: ['A subnet with h host bits holds 2<sup>h</sup> - 2 hosts. Students need 9 host bits, which is a /23 with 510 usable addresses.', 'The Staff group needs 8 host bits, Voice needs 7, Servers need 5, and the WAN link needs 2.', 'The Students subnet covers 172.20.8.0 through 172.20.9.255, so the Staff subnet starts at 172.20.10.0.', 'Assigning the largest subnet first keeps each subnet on a valid boundary and prevents gaps.', 'The RFC 1918 range for class B addresses is 172.16.0.0/12, which covers 172.16.0.0 through 172.31.255.255.']
},
{
  id: 'modern-networks', d: 1, obj: '1.8', min: 7, title: 'Plan IPv6 and software-defined networking',
  brief: '<p>A company is modernizing its network. Select the technology for each requirement. One technology in the list is not needed. Then complete the IPv6 worksheet.</p>',
  evidence: [{ tab: 'IPv6 details', html: table(['Item', 'Value'], [['Server address, full form', '2001:0db8:0000:00a0:0000:0000:0000:0c15'], ['MAC address of host H1', '00-53-00-1A-2B-3C'], ['Address method on the LAN', 'SLAAC with EUI-64 interface identifiers']]) }],
  tasks: [
    pick('a', 'Technology worksheet', ['Requirement', 'Technology'], ['Dual stack', 'Infrastructure as code', 'NAT64', 'Port address translation', 'SASE', 'SD-WAN', 'Tunneling', 'VXLAN', 'Zero trust architecture'], [
      ['Run IPv4 and IPv6 at the same time on every router and host.', 'Dual stack'], ['Carry IPv6 packets between two sites across a provider network that supports only IPv4.', 'Tunneling'], ['Let phones that have only IPv6 addresses open a website that has only an IPv4 address.', 'NAT64'],
      ['Extend a layer 2 segment between two data centers across a layer 3 network.', 'VXLAN'], ['Choose between broadband, LTE, and MPLS for each application from a central controller.', 'SD-WAN'], ['Authenticate and authorize every request, including requests from the internal network.', 'Zero trust architecture'],
      ['Combine wide area networking and cloud-delivered security for remote users in one service.', 'SASE'], ['Keep switch configurations as templates in version control and deploy them automatically.', 'Infrastructure as code']]),
    { type: 'form', id: 'f', title: 'IPv6 worksheet', fields: [
      txt('short', 'Shortest form of the server address', '2001:db8:0:a0::c15'), txt('ll', 'EUI-64 link-local address of H1', 'fe80::253:ff:fe1a:2b3c'),
      sel('len', 'Prefix length that SLAAC requires on the LAN', ['/48', '/56', '/64', '/128'], '/64'),
      sel('ra', 'Message that gives H1 its network prefix', ['Neighbor solicitation', 'Router advertisement', 'DHCP offer', 'ARP reply'], 'Router advertisement')] }],
  why: ['Leading zeros in each group can be removed. The double colon replaces the longest run of zero groups and can appear only once.', 'EUI-64 inserts FFFE in the middle of the MAC address and inverts the seventh bit, so 00 becomes 02. The result is 0253:00FF:FE1A:2B3C.', 'NAT64 translates between the protocols. Tunneling places IPv6 packets inside IPv4 packets and requires IPv6 at both ends.', 'VXLAN places Ethernet frames inside UDP datagrams and supports about 16 million segments.', 'SASE includes SD-WAN and adds security services from the cloud.', 'Port address translation shares one IPv4 address among many hosts and does not involve IPv6.']
},
/* ================= 2. Network implementation ================= */
{
  id: 'vlan-trunk', d: 2, obj: '2.2', min: 8, title: 'Configure VLANs and a trunk on a switch',
  brief: '<p>Switch SW2 is new. Use the command line to match the VLAN plan.</p><ol><li>Create VLAN 20 with the name <code>SALES</code> and VLAN 30 with the name <code>VOICE</code>.</li><li>Make Fa0/5 an access port. Place the computer in VLAN 20 and the desk phone in voice VLAN 30.</li><li>Make Gi0/1 a trunk with native VLAN 99.</li><li>Allow only VLANs 20, 30, and 99 on the trunk.</li><li>Save the configuration.</li></ol>',
  evidence: [{ tab: 'Diagram', html: topo('A desk phone and computer connect to SW2 port Fa0/5. SW2 port Gi0/1 connects to SW1.', 640, 100, { p: [90, 50, 'PC and phone', 'Sales desk 5'], s: [330, 50, 'SW2', '', 1], u: [560, 50, 'SW1'] }, [['p', 's', '', '', 'Fa0/5'], ['s', 'u', '', 'Gi0/1', '']]) }],
  tasks: [
    { type: 'term', id: 't', title: 'Console of SW2', shell: SW2, note: 'The commands follow the style of Cisco IOS. Type ? to list the commands for the current mode. You can abbreviate commands.',
      goals: [
        { label: 'VLAN 20 is named SALES, and VLAN 30 is named VOICE', test: s => /^sales$/i.test(s.vlans[20]) && /^voice$/i.test(s.vlans[30]) },
        { label: 'Fa0/5 is an access port in VLAN 20 with voice VLAN 30', test: s => { const i = s.ifs['Fa0/5']; return i.mode === 'access' && i.vlan === 20 && i.voice === 30; } },
        { label: 'Gi0/1 is a trunk with native VLAN 99', test: s => s.ifs['Gi0/1'].mode === 'trunk' && s.ifs['Gi0/1'].native === 99 },
        { label: 'The trunk allows only VLANs 20, 30, and 99', test: s => has(s.ifs['Gi0/1'].allowed, [20, 30, 99]) },
        { label: 'The finished configuration is saved', test: s => s.saved && s.ifs['Gi0/1'].mode === 'trunk' && s.ifs['Fa0/5'].vlan === 20 }],
      solution: ['enable', 'configure terminal', 'vlan 20', 'name SALES', 'vlan 30', 'name VOICE', 'interface fa0/5', 'switchport mode access', 'switchport access vlan 20', 'switchport voice vlan 30', 'interface gi0/1', 'switchport mode trunk', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan 20,30,99', 'end', 'copy running-config startup-config'] },
    { type: 'form', id: 'f', title: 'Verification', fields: [
      sel('tag', 'Frames that leave the trunk without an 802.1Q tag', ['VLAN 20 frames', 'VLAN 30 frames', 'VLAN 99 frames', 'All frames'], 'VLAN 99 frames'),
      sel('mis', 'Setting that must match on SW1', ['Host name', 'Native VLAN', 'Port number', 'VLAN names'], 'Native VLAN')] }],
  why: ['A voice VLAN lets one access port carry the computer and the phone in separate VLANs. The phone tags its frames, and the computer does not.', 'The trunk adds an 802.1Q tag to every VLAN except the native VLAN.', 'If the native VLAN differs between the two ends, untagged frames change VLANs as they cross the link.', 'The list of allowed VLANs keeps traffic for other VLANs off the trunk.', 'The running configuration is lost at a restart unless it is copied to the startup configuration.']
},
{
  id: 'router-on-a-stick', d: 2, obj: '2.1', min: 9, title: 'Route between VLANs with subinterfaces',
  brief: '<p>Router R1 connects two VLANs to the internet through one trunk. The address of Gi0/1 is already configured.</p><ol><li>Create Gi0/0.20 for VLAN 20 with the address 10.50.20.1/24.</li><li>Create Gi0/0.30 for VLAN 30 with the address 10.50.30.1/24.</li><li>Enable Gi0/0.</li><li>Add a default route to the provider at 203.0.113.1.</li><li>Save the configuration.</li></ol>',
  evidence: [{ tab: 'Diagram', html: topo('SW1 connects to R1 port Gi0/0 with a trunk. R1 port Gi0/1 connects to the provider.', 640, 100, { s: [90, 50, 'SW1', 'VLANs 20 and 30'], r: [330, 50, 'R1', '', 1], p: [560, 50, 'Provider', '203.0.113.1'] }, [['s', 'r', '', '', 'Gi0/0'], ['r', 'p', '', 'Gi0/1', '']]) }],
  tasks: [
    { type: 'term', id: 't', title: 'Console of R1', shell: R1, note: 'Type ? to list the commands for the current mode. After the last step, test the path with ping 192.0.2.80.',
      goals: [
        { label: 'Gi0/0.20 uses VLAN 20 and the address 10.50.20.1/24', test: s => { const i = s.ifs['Gi0/0.20']; return !!i && i.dot1q === 20 && i.ip === '10.50.20.1' && i.mask === '255.255.255.0'; } },
        { label: 'Gi0/0.30 uses VLAN 30 and the address 10.50.30.1/24', test: s => { const i = s.ifs['Gi0/0.30']; return !!i && i.dot1q === 30 && i.ip === '10.50.30.1' && i.mask === '255.255.255.0'; } },
        { label: 'Gi0/0 is enabled', test: s => !s.ifs['Gi0/0'].shut },
        { label: 'The default route points to 203.0.113.1', test: s => s.routes.length === 1 && s.routes[0].len === 0 && s.routes[0].nh === '203.0.113.1' },
        { label: 'The finished configuration is saved', test: s => s.saved && s.routes.length > 0 && !!s.ifs['Gi0/0.20'] && !!s.ifs['Gi0/0.30'] }],
      solution: ['enable', 'configure terminal', 'interface gi0/0', 'no shutdown', 'interface gi0/0.20', 'encapsulation dot1q 20', 'ip address 10.50.20.1 255.255.255.0', 'interface gi0/0.30', 'encapsulation dot1q 30', 'ip address 10.50.30.1 255.255.255.0', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'end', 'ping 192.0.2.80', 'write memory'] },
    { type: 'form', id: 'f', title: 'Next steps', fields: [
      sel('pat', 'Translation that lets 200 private hosts share 203.0.113.2', ['Static NAT', 'NAT64', 'PAT', 'Port forwarding'], 'PAT'),
      sel('gw', 'Default gateway of a computer in VLAN 30', ['10.50.20.1', '10.50.30.1', '203.0.113.1', '203.0.113.2'], '10.50.30.1'),
      sel('fhrp', 'Address that clients use if R1 and a second router share a first hop redundancy protocol', ['The virtual IP address', 'The physical address of R1', 'The provider address', 'The broadcast address'], 'The virtual IP address')] }],
  why: ['Each subinterface reads the 802.1Q tag of one VLAN and serves as the default gateway for that VLAN.', 'A subinterface stays down while the physical interface is shut down.', 'The route 0.0.0.0 0.0.0.0 matches every destination, so the router uses it when no other route matches.', 'PAT gives each connection a different port number, so many private hosts can share one public address.', 'With a first hop redundancy protocol, the standby router takes over the virtual IP address, and clients keep the same gateway.']
},
{
  id: 'route-selection', d: 2, obj: '2.1', min: 8, title: 'Predict the path that a router selects',
  brief: '<p>Use the routing table of R7 to select the next hop for each destination. Then select the route that a router installs when two sources offer the same prefix.</p>',
  evidence: [{ tab: 'Routing table', html: '<pre>R7# show ip route\nCodes: C - connected, S - static, D - EIGRP, O - OSPF\n       * - candidate default\n\nS*   0.0.0.0/0       [1/0]     via 198.51.100.1\nO    10.0.0.0/8      [110/20]  via 10.255.0.2\nD    10.40.0.0/16    [90/3072] via 10.255.0.6\nO    10.40.12.0/22   [110/65]  via 10.255.0.10\nS    10.40.12.64/26  [1/0]     via 10.255.0.14</pre>' },
    { tab: 'Default distances', html: table(['Source', 'Administrative distance'], [['Connected', '0'], ['Static', '1'], ['External BGP', '20'], ['Internal EIGRP', '90'], ['OSPF', '110']]) }],
  tasks: [
    pick('a', 'Next hop for each destination', ['Destination', 'Next hop'], ['10.255.0.2', '10.255.0.6', '10.255.0.10', '10.255.0.14', '198.51.100.1'], [['10.40.12.70', '10.255.0.14'], ['10.40.12.200', '10.255.0.10'], ['10.40.15.9', '10.255.0.10'], ['10.40.16.9', '10.255.0.6'], ['10.90.1.1', '10.255.0.2'], ['192.0.2.44', '198.51.100.1']]),
    pick('b', 'Two sources for 10.77.0.0/16', ['Sources', 'Installed route'], ['External BGP', 'Internal EIGRP', 'OSPF', 'Static'], [['OSPF and internal EIGRP', 'Internal EIGRP'], ['OSPF and external BGP', 'External BGP'], ['Internal EIGRP and a static route with the default distance', 'Static'], ['OSPF and a static route with a distance of 130', 'OSPF']]),
    { type: 'form', id: 'f', title: 'Selection rules', fields: [
      sel('ord', 'Order in which the router compares routes', ['Metric, administrative distance, prefix length', 'Administrative distance, prefix length, metric', 'Prefix length, administrative distance, metric'], 'Prefix length, administrative distance, metric'),
      sel('bgp', 'Protocol that exchanges routes between autonomous systems on the internet', ['BGP', 'EIGRP', 'OSPF', 'RIP'], 'BGP')] }],
  why: ['The router always uses the longest prefix that contains the destination. Distance and metric do not matter when the prefix lengths differ.', 'The /26 covers 10.40.12.64 through 10.40.12.127, so it matches 10.40.12.70 but not 10.40.12.200.', 'The /22 covers 10.40.12.0 through 10.40.15.255. The address 10.40.16.9 is outside that range and matches the /16.', 'When two sources offer the same prefix, the lower administrative distance wins.', 'A static route with a distance of 130 is a floating static route. The router installs it only if the OSPF route disappears.']
},
{
  id: 'spanning-tree', d: 2, obj: '2.2', min: 8, title: 'Determine spanning tree port roles',
  brief: '<p>Three switches form a triangle, and every link runs at 1 Gbps. Use the bridge information to find the root bridge and the role of each port.</p>',
  evidence: [{ tab: 'Diagram', html: topo('SW1, SW2, and SW3 form a triangle.', 640, 260, { a: [120, 215, 'SW1'], b: [320, 40, 'SW2'], c: [520, 215, 'SW3'] }, [['a', 'b', '', 'Gi0/1', 'Gi0/1'], ['b', 'c', '', 'Gi0/2', 'Gi0/1'], ['a', 'c', '', 'Gi0/2', 'Gi0/2']]) }, { tab: 'Bridge information', html: table(['Switch', 'Priority', 'MAC address'], [['SW1', '32768', '00-53-00-CC-00-01'], ['SW2', '24576', '00-53-00-EE-00-02'], ['SW3', '32768', '00-53-00-0A-00-03']]) }],
  tasks: [
    pick('a', 'Port roles', ['Port', 'Role'], ['Root port', 'Designated port', 'Blocked port'], [['SW1 Gi0/1', 'Root port'], ['SW1 Gi0/2', 'Blocked port'], ['SW2 Gi0/1', 'Designated port'], ['SW2 Gi0/2', 'Designated port'], ['SW3 Gi0/1', 'Root port'], ['SW3 Gi0/2', 'Designated port']]),
    { type: 'form', id: 'f', title: 'Design questions', fields: [
      sel('root', 'Root bridge', ['SW1', 'SW2', 'SW3'], 'SW2'), sel('next', 'Switch that becomes the root bridge if SW2 fails', ['SW1', 'SW3'], 'SW3'),
      sel('guard', 'Feature that disables a user port when a switch is connected to it', ['BPDU guard', 'Jumbo frames', 'Link aggregation', 'Port mirroring'], 'BPDU guard'),
      sel('lacp', 'LACP modes that form a bundle between SW1 and SW2', ['Passive and passive', 'On and active', 'Active and passive'], 'Active and passive'),
      sel('lag', 'How spanning tree treats two links in an LACP bundle', ['It blocks one of the links', 'It treats them as one logical link', 'It elects two root bridges'], 'It treats them as one logical link')] }],
  why: ['The switch with the lowest bridge ID becomes the root. The bridge ID compares the priority first, so SW2 wins with 24576.', 'Every port on the root bridge is a designated port. SW1 and SW3 use their direct links to SW2 as root ports.', 'On the link between SW1 and SW3, both switches have the same cost to the root. The lower bridge ID wins, and the priorities are equal, so the lower MAC address decides. SW3 has the lower MAC address and keeps the designated port.', 'SW1 Gi0/2 blocks traffic, which removes the loop.', 'An LACP bundle requires at least one active side. Two passive sides wait for each other.']
},
{
  id: 'wireless-design', d: 2, obj: '2.3', min: 7, title: 'Plan channels and security for a wireless network',
  brief: '<p>A college library is installing six access points. In the 2.4 GHz band, use only channels that do not overlap. Access points that are neighbors must not share a channel. The channels for AP1 and AP2 are already set.</p><p>Complete the channel plan, and then select the settings that meet the requirements.</p><ul><li>Staff sign in with individual accounts from a RADIUS server.</li><li>Visitors accept the terms of use on a web page.</li><li>Devices keep their connection as people walk through the building.</li></ul>',
  evidence: [{ tab: 'Floor plan', html: topo('Six access points in two rows. Lines join neighbors.', 640, 190, { a: [80, 40, 'AP1', 'Channel 1', 1], b: [175, 150, 'AP2', 'Channel 6', 1], c: [270, 40, 'AP3'], d: [365, 150, 'AP4'], e: [460, 40, 'AP5'], f: [555, 150, 'AP6'] }, [['a', 'b'], ['a', 'c'], ['b', 'c'], ['b', 'd'], ['c', 'd'], ['c', 'e'], ['d', 'e'], ['d', 'f'], ['e', 'f']]) }, { tab: 'Neighbors', html: table(['Access point', 'Neighbors'], [['AP1', 'AP2, AP3'], ['AP2', 'AP1, AP3, AP4'], ['AP3', 'AP1, AP2, AP4, AP5'], ['AP4', 'AP2, AP3, AP5, AP6'], ['AP5', 'AP3, AP4, AP6'], ['AP6', 'AP4, AP5']]) }],
  tasks: [
    pick('a', '2.4 GHz channel plan', ['Access point', 'Channel'], ['1', '3', '6', '8', '11'], [['AP3', '11'], ['AP4', '1'], ['AP5', '6'], ['AP6', '11']]),
    { type: 'form', id: 'f', title: 'Wireless settings', fields: [
      sel('w', '2.4 GHz channel width', ['20 MHz', '40 MHz', '80 MHz'], '20 MHz', '40 MHz'),
      sel('sec', 'Staff network security', ['Open', 'WEP', 'WPA2-Personal', 'WPA3-Enterprise'], 'WPA3-Enterprise', 'WPA2-Personal'),
      sel('guest', 'Visitor network sign-in', ['Captive portal', 'MAC filtering', 'Pre-shared key', '802.1X certificates'], 'Captive portal'),
      sel('ssid', 'Network name on the six access points', ['A different SSID on each access point', 'The same SSID on every access point', 'A hidden SSID on every other access point'], 'The same SSID on every access point'),
      tog('steer', 'Band steering to 5 GHz', false, true),
      sel('ant', 'Antenna for a link to a building 300 m away', ['Omnidirectional', 'Directional'], 'Directional')] }],
  why: ['Channels 1, 6, and 11 are the three channels that do not overlap in the 2.4 GHz band in North America. A 40 MHz channel leaves no room for three separate channels.', 'AP3 is a neighbor of AP1 and AP2, so only channel 11 remains. The same reasoning gives AP4 channel 1, AP5 channel 6, and AP6 channel 11.', 'WPA3-Enterprise uses 802.1X and a RADIUS server, so each person has an individual sign-in.', 'Access points that share an SSID form an extended service set, which lets a device roam.', 'Band steering moves capable devices to 5 GHz, which has more channels. A directional antenna focuses the signal on one distant point.']
},
{
  id: 'rack-installation', d: 2, obj: '2.4', min: 7, title: 'Plan power and cooling for an equipment rack',
  brief: '<p>A new rack must keep running for at least 10 minutes after a power failure. The load must not exceed 80 percent of the UPS capacity. Select the lowest-cost UPS that meets both requirements.</p><p>The front of the rack faces the cold aisle. The switch ports face the rear of the rack.</p>',
  evidence: [{ tab: 'Equipment', html: table(['Device', 'Quantity', 'Watts each'], [['Switch', '2', '450'], ['Server', '3', '500'], ['Firewall', '1', '150'], ['Router', '1', '200']]) }, { tab: 'UPS models', html: table(['Model', 'Capacity', 'Runtime at this load', 'Price'], [['A', '3,000 W', '15 minutes', '$1,900'], ['B', '4,000 W', '12 minutes', '$2,800'], ['C', '4,000 W', '6 minutes', '$2,200'], ['D', '6,000 W', '25 minutes', '$4,700']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Rack plan', fields: [
      txt('load', 'Total load in watts', '2750', '', ['2,750', '2750 W', '2,750 W']), sel('ups', 'UPS model', ['Model A', 'Model B', 'Model C', 'Model D'], 'Model B'),
      sel('air', 'Airflow direction for the switches', ['Port-side intake', 'Port-side exhaust'], 'Port-side exhaust'),
      sel('fire', 'Fire suppression for the room', ['Clean agent gas', 'Water sprinklers only', 'Portable water extinguisher'], 'Clean agent gas'),
      sel('hum', 'Risk when the humidity falls to 10 percent', ['Condensation', 'Corrosion', 'Electrostatic discharge'], 'Electrostatic discharge')] },
    pick('a', 'Installation terms', ['Description', 'Term'], ['Fiber distribution panel', 'Intermediate distribution frame', 'Main distribution frame', 'Patch panel', 'Power distribution unit'], [['Room that holds the core switch and the provider circuit', 'Main distribution frame'], ['Closet on each floor that holds the access switches', 'Intermediate distribution frame'], ['Rack unit that terminates the copper cables from the wall jacks', 'Patch panel'], ['Rack unit that terminates fiber strands', 'Fiber distribution panel'], ['Strip of outlets that delivers power from the UPS to the devices', 'Power distribution unit']])],
  why: ['The load is 2 x 450 + 3 x 500 + 150 + 200 = 2,750 W.', 'An 80 percent limit requires a capacity of at least 2,750 / 0.8 = 3,438 W, which excludes model A. Model C has a short runtime. Model B costs less than model D.', 'The ports face the hot aisle at the rear. Port-side exhaust draws cool air from the front and releases warm air at the ports.', 'A clean agent stops a fire without water, which would damage the equipment.', 'Dry air allows static charge to build up. High humidity causes condensation and corrosion.']
},
/* ================= 3. Network operations ================= */
{
  id: 'change-management', d: 3, obj: '3.1', min: 7, title: 'Use network documentation and manage a change',
  brief: '<p>The network team is preparing to replace a distribution switch. Select the document that answers each question. Then place the change management steps in order.</p><p>In this company, users receive notice after the change is approved, and the technician backs up the configuration at the start of the maintenance window.</p>',
  tasks: [
    pick('a', 'Documentation', ['Question', 'Document'], ['Asset inventory', 'Cable map', 'IP address management', 'Layer 1 diagram', 'Layer 3 diagram', 'Rack diagram', 'Service-level agreement', 'Wireless heat map'], [['Which routers and subnets does traffic cross between two sites?', 'Layer 3 diagram'], ['Which physical ports connect SW1 to SW2?', 'Layer 1 diagram'], ['Which rack unit holds the backup firewall?', 'Rack diagram'], ['Which addresses in 10.30.8.0/24 are free?', 'IP address management'], ['Which patch panel port serves wall jack 3-114?', 'Cable map'], ['When does the warranty of each switch end?', 'Asset inventory'], ['Where on floor 2 is the signal weaker than -67 dBm?', 'Wireless heat map'], ['How many hours may the provider take to restore the circuit?', 'Service-level agreement']]),
    { type: 'order', id: 'o', title: 'Change management steps', items: ['Submit a change request that states the purpose and scope', 'Analyze the risk and write a rollback plan', 'Obtain approval from the change advisory board', 'Notify the affected users of the maintenance window', 'Back up the current configuration', 'Replace the switch', 'Verify that the network works as expected', 'Update the diagrams and the asset inventory'] },
    { type: 'form', id: 'f', title: 'Life cycle', fields: [
      sel('eol', 'Status of a model that the vendor no longer sells but still patches', ['Decommissioned', 'End of support', 'End of life'], 'End of life'),
      sel('eos', 'Status of a model that receives no more security patches', ['End of support', 'End of life', 'Production'], 'End of support'),
      sel('gold', 'Approved configuration that reveals unauthorized changes', ['Startup configuration', 'Baseline configuration', 'Backup configuration'], 'Baseline configuration')] }],
  why: ['A layer 1 diagram shows ports and cables. A layer 3 diagram shows routers, subnets, and IP addresses.', 'The rollback plan comes before approval because the board needs to know how the team will recover from a failure.', 'Verification comes before documentation so that the documents describe a network that works.', 'End of life means that the vendor stopped selling the product. End of support means that patches and assistance have ended, which creates a security risk.']
},
{
  id: 'network-monitoring', d: 3, obj: '3.2', min: 7, title: 'Configure monitoring and read syslog messages',
  brief: '<p>A security audit found that the network team polls its switches with SNMPv2c and the community string <code>public</code>. Correct the SNMP settings.</p><p>Then flag every message that has a severity of error or a more severe level. The number between the hyphens is the severity.</p>',
  evidence: [{ tab: 'Audit requirements', html: '<p>SNMP must authenticate the sender and encrypt the data. The monitoring server polls each switch every five minutes. Each switch must also send a message to the server when an interface fails.</p>' }],
  tasks: [
    { type: 'form', id: 'f', title: 'SNMP settings on SW1', fields: [
      sel('ver', 'Version', ['SNMPv1', 'SNMPv2c', 'SNMPv3'], 'SNMPv3', 'SNMPv2c'),
      sel('lvl', 'Security level', ['No authentication, no encryption', 'Authentication only', 'Authentication and encryption'], 'Authentication and encryption', 'No authentication, no encryption'),
      sel('comm', 'Community string public', ['Keep', 'Remove'], 'Remove', 'Keep'),
      sel('trap', 'Message that the switch sends when an interface fails', ['Get request', 'Set request', 'Trap'], 'Trap'),
      sel('p1', 'Port on the switch that receives polls', ['UDP 161', 'UDP 162', 'UDP 514', 'TCP 443'], 'UDP 161'), sel('p2', 'Port on the server that receives messages from the switch', ['UDP 161', 'UDP 162', 'UDP 514', 'TCP 443'], 'UDP 162')] },
    { type: 'spot', id: 's', title: 'Syslog messages', parts: [{ t: '02:10:04 SW1 %SYS-5-CONFIG_I: Configured from console by admin' }, { t: '02:14:31 SW1 %LINK-3-UPDOWN: Interface GigabitEthernet0/2, changed state to down', bad: 1 }, { t: '02:14:32 SW1 %LINEPROTO-5-UPDOWN: Line protocol on GigabitEthernet0/2, changed state to down' }, { t: '02:20:00 R1 %SYS-6-CLOCKUPDATE: System clock has been updated' }, { t: '02:31:47 SW4 %PM-4-ERR_DISABLE: bpduguard error detected on Fa0/3' }, { t: '02:40:12 R1 %SYS-2-MALLOCFAIL: Memory allocation of 65536 bytes failed', bad: 1 }, { t: '02:41:55 SW2 %PLATFORM_ENV-1-FAN: Faulty fan detected', bad: 1 }, { t: '02:44:09 R1 %OSPF-5-ADJCHG: Neighbor 10.255.0.2 changed state to full' }] },
    pick('a', 'Monitoring methods', ['Question', 'Method'], ['Baseline metrics', 'Flow data', 'Packet capture', 'SIEM', 'SNMP polling'], [['Which two hosts exchanged the most data yesterday?', 'Flow data'], ['What did each packet of a failed TLS handshake contain?', 'Packet capture'], ['How full is each uplink, measured every five minutes?', 'SNMP polling'], ['Did one account fail to sign in on six devices within a minute?', 'SIEM'], ['Is 70 percent CPU use normal for this router on a Monday?', 'Baseline metrics']])],
  why: ['SNMPv3 supports authentication and encryption. SNMPv1 and SNMPv2c send the community string as plain text.', 'The server polls the switch at UDP 161. The switch sends traps to the server at UDP 162.', 'Syslog severity runs from 0 for emergency to 7 for debugging, so a lower number is more severe. Error is level 3.', 'Level 4 is warning, level 5 is notice, and level 6 is informational.', 'Flow data summarizes who communicated and how much. A packet capture holds the full content. A SIEM collects logs from many devices and finds patterns across them.']
},
{
  id: 'disaster-recovery', d: 3, obj: '3.3', min: 7, title: 'Calculate disaster recovery metrics',
  brief: '<p>A database server failed at 15:00 on Tuesday. Use the records to calculate the metrics and to compare the result with the business requirements. Enter hours as numbers.</p>',
  evidence: [{ tab: 'Tuesday outage', html: table(['Time', 'Event'], [['01:00', 'The nightly backup completed'], ['15:00', 'The server failed'], ['19:00', 'Service resumed with the data from the 01:00 backup']]) }, { tab: 'Yearly record', html: table(['Item', 'Value'], [['Hours of operation', '8,720'], ['Failures', '4'], ['Repair times', '2, 3, 5, and 6 hours']]) }, { tab: 'Requirements', html: table(['Objective', 'Limit'], [['Recovery point objective (RPO)', '1 hour'], ['Recovery time objective (RTO)', '6 hours']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'Metrics', fields: [
      txt('loss', 'Hours of data lost on Tuesday', '14'), txt('down', 'Hours of downtime on Tuesday', '4'), txt('mttr', 'MTTR for the year, in hours', '4'), txt('mtbf', 'MTBF for the year, in hours', '2180', '', ['2,180']),
      sel('miss', 'Result for Tuesday', ['Both objectives were met', 'The RPO was missed and the RTO was met', 'The RTO was missed and the RPO was met', 'Both objectives were missed'], 'The RPO was missed and the RTO was met'),
      sel('fix', 'Change that corrects the result', ['Buy a faster server', 'Move the nightly backup to 03:00', 'Replicate the database every 30 minutes', 'Sign a new support contract'], 'Replicate the database every 30 minutes')] },
    pick('a', 'Recovery terms', ['Description', 'Term'], ['Active-active', 'Active-passive', 'Cold site', 'Hot site', 'Tabletop exercise', 'Validation test', 'Warm site'], [['A building with power and cooling. Equipment arrives after the disaster.', 'Cold site'], ['A site with installed equipment. Staff restore the latest backup before use.', 'Warm site'], ['A site with running equipment and current data that can take over in minutes.', 'Hot site'], ['Two firewalls that both carry traffic at all times.', 'Active-active'], ['Two firewalls. The second carries traffic only after the first fails.', 'Active-passive'], ['Managers discuss their response to a fictional flood in a meeting room.', 'Tabletop exercise'], ['The team moves live service to the recovery site to prove that the plan works.', 'Validation test']])],
  why: ['The RPO limits the amount of data that can be lost. The last backup was 14 hours old, which is more than the limit of 1 hour.', 'The RTO limits the downtime. Service resumed after 4 hours, which is less than the limit of 6 hours.', 'MTTR is the total repair time divided by the number of repairs: 16 / 4 = 4 hours.', 'MTBF is the operating time divided by the number of failures: 8,720 / 4 = 2,180 hours.', 'Replication every 30 minutes limits the loss to about 30 minutes. A different backup time still leaves up to 24 hours between copies.']
},
{
  id: 'dhcp-scope', d: 3, obj: '3.4', min: 8, title: 'Create a DHCP scope for a guest VLAN',
  brief: '<p>Create a scope for VLAN 40, which serves guest tablets in a waiting room. Most guests stay for less than two hours.</p><ul><li>The scope covers every usable address in the subnet.</li><li>An exclusion range protects the static addresses.</li><li>The check-in printer always receives the same address from DHCP.</li><li>The DHCP server is in a different VLAN.</li></ul>',
  evidence: [{ tab: 'Address plan', html: table(['Item', 'Value'], [['VLAN 40 subnet', '10.30.40.0/24'], ['Router interface for VLAN 40', '10.30.40.1'], ['Static addresses', '10.30.40.1 to 10.30.40.20'], ['DNS server', '10.30.10.10'], ['DHCP server', '10.30.10.5'], ['Check-in printer', '10.30.40.50, MAC address 00-53-00-5E-10-50']]) }],
  tasks: [
    { type: 'form', id: 'f', title: 'New scope', fields: [
      txt('s', 'Start address', '10.30.40.1'), txt('e', 'End address', '10.30.40.254'), txt('m', 'Subnet mask', '255.255.255.0'), txt('x1', 'Exclusion start', '10.30.40.1'), txt('x2', 'Exclusion end', '10.30.40.20'),
      sel('lease', 'Lease duration', ['2 hours', '8 days', '30 days', 'Unlimited'], '2 hours', '8 days'), txt('o3', 'Option 3, router', '10.30.40.1'), txt('o6', 'Option 6, DNS server', '10.30.10.10'),
      txt('res', 'Reserved address for MAC address 00-53-00-5E-10-50', '10.30.40.50'), txt('relay', 'Relay (IP helper) address on the VLAN 40 router interface', '10.30.10.5')] },
    { type: 'order', id: 'o', title: 'Messages in a new lease', items: ['Discover', 'Offer', 'Request', 'Acknowledge'] }],
  why: ['The usable addresses in 10.30.40.0/24 run from .1 to .254. The exclusion stops the server from leasing .1 to .20.', 'A short lease returns addresses to the pool soon after guests leave. A long lease can exhaust the pool.', 'A reservation links a MAC address to an IP address. The printer keeps its DHCP configuration and always receives the same address.', 'Routers do not forward broadcasts. The relay on the VLAN 40 interface sends each Discover message to the server at 10.30.10.5.', 'The four messages form the word DORA: Discover, Offer, Request, Acknowledge.']
},
{
  id: 'dns-zone', d: 3, obj: '3.4', min: 7, title: 'Create records in a DNS zone',
  brief: '<p>Northgate is moving its public zone, <code>northgate.example</code>, to a new DNS provider. Select the record type and the value for each requirement.</p>',
  evidence: [{ tab: 'Hosts', html: table(['Host', 'Address'], [['www.northgate.example', '192.0.2.80 and 2001:db8:20::80'], ['mail.northgate.example', '192.0.2.25'], ['ns1.dns-host.example', 'Name server of the new provider']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Zone worksheet', head: ['Requirement', 'Type', 'Value'], rows: (() => {
      const t = ['A', 'AAAA', 'CNAME', 'MX', 'NS', 'PTR', 'TXT'], v = ['192.0.2.25', '192.0.2.80', '2001:db8:20::80', 'mail.northgate.example', 'ns1.dns-host.example', 'v=spf1 mx -all', 'www.northgate.example'];
      return [['Resolve www to an IPv4 address.', 'A', '192.0.2.80'], ['Resolve www to an IPv6 address.', 'AAAA', '2001:db8:20::80'], ['Make shop an alias of www.', 'CNAME', 'www.northgate.example'], ['Direct incoming email for the domain to the mail server.', 'MX', 'mail.northgate.example'], ['State which servers may send email for the domain.', 'TXT', 'v=spf1 mx -all'], ['Name the authoritative server for the zone.', 'NS', 'ns1.dns-host.example'], ['Resolve 192.0.2.25 to a host name.', 'PTR', 'mail.northgate.example']].map(([q, a, b], i) => [q, cell('t' + i, t, a), cell('v' + i, v, b)]);
    })() },
    { type: 'form', id: 'f', title: 'DNS operations', fields: [
      txt('ptr', 'Full name of the reverse record for 192.0.2.25', '25.2.0.192.in-addr.arpa', '', ['25.2.0.192.in-addr.arpa.']),
      sel('ttl', 'Change to make one day before the address of www changes', ['Raise the TTL', 'Lower the TTL', 'Delete the NS record'], 'Lower the TTL'),
      sel('sec', 'Feature that signs records so that resolvers can detect forged answers', ['DNSSEC', 'DNS over HTTPS', 'DNS over TLS', 'Recursive lookup'], 'DNSSEC'),
      sel('doh', 'Protocol that encrypts DNS queries on TCP 443', ['DNS over TLS', 'DNSSEC', 'DNS over HTTPS'], 'DNS over HTTPS')] }],
  why: ['An A record holds an IPv4 address, and an AAAA record holds an IPv6 address.', 'A CNAME record points to another name. If the address of www changes, shop follows without an edit.', 'An MX record points to a host name, not to an IP address.', 'A reverse record reverses the octets of the address and ends with in-addr.arpa.', 'Resolvers keep an answer until its TTL expires. A low TTL before the move limits how long visitors use the old address.', 'DNSSEC proves that an answer is authentic but does not encrypt it. DNS over HTTPS uses TCP 443, and DNS over TLS uses TCP 853.']
},
{
  id: 'remote-access', d: 3, obj: '3.5', min: 6, title: 'Choose remote access and management methods',
  brief: '<p>A law firm is reviewing how people and administrators connect to its network. Select the method for each situation, configure two VPN profiles, and secure the management services of a switch.</p>',
  tasks: [
    pick('a', 'Connection methods', ['Situation', 'Method'], ['API', 'Clientless VPN', 'Client-to-site VPN', 'Console port', 'Jump box', 'Site-to-site VPN', 'SSH'], [['Every host in the branch office must reach headquarters. Users install nothing.', 'Site-to-site VPN'], ['An attorney at home uses software on a firm laptop to reach several internal applications.', 'Client-to-site VPN'], ['A consultant opens one internal web application in a browser and cannot install software.', 'Clientless VPN'], ['A new switch has no IP address.', 'Console port'], ['Administrators must manage all servers from one hardened host that records their sessions.', 'Jump box'], ['A script reads the configuration of 200 switches as JSON.', 'API'], ['An administrator needs an encrypted command line on a switch across the network.', 'SSH']]),
    { type: 'form', id: 'f', title: 'VPN profiles', fields: [
      sel('p1', 'Profile 1: the firm must inspect all internet traffic from the laptop', ['Split tunnel', 'Full tunnel'], 'Full tunnel'), sel('p2', 'Profile 2: video calls go directly to the internet, and only internal traffic uses the VPN', ['Split tunnel', 'Full tunnel'], 'Split tunnel'),
      sel('oob', 'Management path that works while the production network is down', ['In-band management', 'Out-of-band management'], 'Out-of-band management')] },
    { type: 'form', id: 'h', title: 'Management services on SW1', fields: [tog('tel', 'Telnet, TCP 23', true, false), tog('ssh', 'SSH, TCP 22', false, true), tog('http', 'HTTP, TCP 80', true, false), tog('https', 'HTTPS, TCP 443', false, true)] }],
  why: ['A site-to-site VPN connects two networks through their firewalls or routers. A client-to-site VPN connects one device.', 'A clientless VPN runs in the browser and suits access to a small number of web applications.', 'The console port works without an IP address, which makes it the starting point for a new switch.', 'A full tunnel sends all traffic through the firm. A split tunnel sends only internal traffic through the VPN.', 'Telnet and HTTP send passwords as plain text. SSH and HTTPS encrypt them.']
},
/* ================= 4. Network security ================= */
{
  id: 'acl-rules', d: 4, obj: '4.3, 1.4', min: 8, title: 'Write an access control list for a screened subnet',
  brief: '<p>The firewall reads its rules from top to bottom and stops at the first match. Complete the rules in the order shown.</p><ul><li>Guests can open websites through HTTPS but cannot reach any internal host.</li><li>Anyone can send queries to the public DNS server. Zone transfers are not allowed.</li><li>Only the administrator subnet can manage the web server with an encrypted command line.</li><li>All other traffic is blocked.</li></ul>',
  evidence: [{ tab: 'Diagram', html: topo('The firewall connects the internet, the guest network, the internal networks, and the screened subnet.', 640, 230, { f: [320, 115, 'Firewall', '', 1], i: [90, 45, 'Internet'], g: [90, 185, 'Guest', '10.99.0.0/16'], n: [550, 45, 'Internal', '10.10.0.0/16'], d: [550, 185, 'Screened subnet', '192.0.2.0/24'] }, [['f', 'i'], ['f', 'g'], ['f', 'n'], ['f', 'd']]) }, { tab: 'Address objects', html: table(['Name', 'Address'], [['Guest network', '10.99.0.0/16'], ['Internal networks', '10.10.0.0/16'], ['Administrator subnet', '10.10.5.0/24'], ['Web server', '192.0.2.10'], ['DNS server', '192.0.2.53']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Firewall rules', head: ['Rule', 'Action', 'Source', 'Destination', 'Port'], rows: (() => {
      const n = ['Any', 'Administrator subnet', 'DNS server', 'Guest network', 'Internal networks', 'Web server'], p = ['Any', 'TCP 22', 'TCP 23', 'TCP 53', 'TCP 443', 'UDP 53'];
      return [['1. Guest isolation', 'Deny', 'Guest network', 'Internal networks', 'Any'], ['2. Guest web access', 'Allow', 'Guest network', 'Any', 'TCP 443'], ['3. Public DNS queries', 'Allow', 'Any', 'DNS server', 'UDP 53'], ['4. Web server management', 'Allow', 'Administrator subnet', 'Web server', 'TCP 22'], ['5. All other traffic', 'Deny', 'Any', 'Any', 'Any']].map(([r, a, s, d, q], i) => [r, cell('a' + i, ACT, a), cell('s' + i, n, s), cell('d' + i, n, d), cell('p' + i, p, q)]);
    })() },
    { type: 'form', id: 'f', title: 'Rule order', fields: [sel('swap', 'Result if rules 1 and 2 change places', ['Guests lose access to all websites', 'Guests can open HTTPS sites on internal servers', 'Administrators cannot use SSH', 'Nothing changes'], 'Guests can open HTTPS sites on internal servers')] },
    pick('b', 'Secure replacements', ['Insecure service', 'Replacement'], ['HTTPS, TCP 443', 'LDAPS, TCP 636', 'SFTP, TCP 22', 'SMTPS, TCP 587', 'SSH, TCP 22'], [['Telnet, TCP 23', 'SSH, TCP 22'], ['FTP, TCP 20 and 21', 'SFTP, TCP 22'], ['HTTP, TCP 80', 'HTTPS, TCP 443'], ['LDAP, TCP 389', 'LDAPS, TCP 636'], ['SMTP, TCP 25', 'SMTPS, TCP 587']])],
  why: ['Rule 1 must come before rule 2. The destination Any in rule 2 includes the internal networks.', 'Standard DNS queries use UDP 53. TCP 53 carries zone transfers, which this policy does not allow, and very large answers.', 'SSH at TCP 22 encrypts the command line. Telnet at TCP 23 does not.', 'The last rule blocks everything that no earlier rule allows. Many firewalls apply this rule by default, which is called an implicit deny.', 'SFTP runs inside an SSH connection, so both use TCP 22.']
},
{
  id: 'switch-hardening', d: 4, obj: '4.3', min: 9, title: 'Harden the ports of an access switch',
  brief: '<p>Switch SW3 is in a public lobby. Use the command line to secure it.</p><ol><li>Fa0/1 connects the reception PC. Make it an access port and enable port security for one MAC address. The switch must learn the address and keep it in the configuration.</li><li>If another device uses Fa0/1, the switch must drop its traffic and count the violation. The port must stay up.</li><li>Fa0/2 through Fa0/4 are unused. Place them in VLAN 999 and shut them down.</li><li>Change the native VLAN of the trunk Gi0/1 from VLAN 1 to VLAN 999.</li><li>Save the configuration.</li></ol>',
  tasks: [
    { type: 'term', id: 't', title: 'Console of SW3', shell: SW3, note: 'Type ? to list the commands for the current mode. The command interface range fa0/2-4 selects several ports.',
      goals: [
        { label: 'Fa0/1 is an access port with port security for one address', test: s => { const i = s.ifs['Fa0/1']; return i.mode === 'access' && i.ps && i.max === 1; } },
        { label: 'Fa0/1 learns the address and keeps it in the configuration', test: s => s.ifs['Fa0/1'].sticky },
        { label: 'A violation drops traffic, is counted, and leaves the port up', test: s => s.ifs['Fa0/1'].viol === 'restrict' },
        { label: 'Fa0/2 through Fa0/4 are in VLAN 999 and shut down', test: s => [2, 3, 4].every(n => s.ifs['Fa0/' + n].vlan === 999 && s.ifs['Fa0/' + n].shut) },
        { label: 'Gi0/1 is a trunk with native VLAN 999', test: s => s.ifs['Gi0/1'].native === 999 && s.ifs['Gi0/1'].mode === 'trunk' },
        { label: 'The finished configuration is saved', test: s => s.saved && s.ifs['Fa0/1'].ps && s.ifs['Fa0/2'].shut && s.ifs['Gi0/1'].native === 999 }],
      solution: ['enable', 'configure terminal', 'interface fa0/1', 'switchport mode access', 'switchport port-security', 'switchport port-security maximum 1', 'switchport port-security mac-address sticky', 'switchport port-security violation restrict', 'interface range fa0/2-4', 'switchport mode access', 'switchport access vlan 999', 'shutdown', 'interface gi0/1', 'switchport trunk native vlan 999', 'end', 'show port-security', 'write memory'] },
    { type: 'form', id: 'f', title: 'Security review', fields: [
      sel('flood', 'Attack that the address limit on Fa0/1 stops', ['DNS poisoning', 'MAC flooding', 'Phishing', 'Tailgating'], 'MAC flooding'),
      sel('hop', 'Attack that an unused native VLAN helps to prevent', ['Evil twin', 'ARP poisoning', 'Shoulder surfing', 'VLAN hopping'], 'VLAN hopping'),
      sel('pw', 'Action for the factory password of a new switch', ['Change it before deployment', 'Record it in the ticket', 'Keep it until the first audit'], 'Change it before deployment')] }],
  why: ['A sticky address is learned from traffic and written to the running configuration. Saving the configuration keeps it after a restart.', 'The violation mode restrict drops the traffic and counts it. The mode protect drops the traffic without a count, and the mode shutdown disables the port.', 'A port that is shut down gives a visitor no access. VLAN 999 has no gateway, so a port that someone enables by mistake still leads nowhere.', 'A double-tagging attack requires the attacker to be in the native VLAN of a trunk. No user port belongs to an active VLAN 999.', 'MAC flooding sends thousands of source addresses to fill the address table. A limit of one address stops the attack at the port.']
},
{
  id: 'attack-identification', d: 4, obj: '4.2, 4.3', min: 8, title: 'Identify network attacks and select defenses',
  brief: '<p>The security team collected evidence from seven incidents. Identify each attack and select the control that stops it. Then flag the two entries in the ARP cache that show an active attack.</p>',
  tasks: [
    { type: 'grid', id: 'g', title: 'Incident worksheet', head: ['Evidence', 'Attack', 'Control'], rows: (() => {
      const a = ['ARP poisoning', 'Distributed denial of service', 'DNS poisoning', 'Evil twin', 'MAC flooding', 'Rogue DHCP server', 'VLAN hopping'], c = ['DHCP snooping', 'DNSSEC validation', 'Dynamic ARP inspection', 'Port security', 'Traffic scrubbing by the provider', 'Unused native VLAN on trunks', 'WPA3-Enterprise with certificate validation'];
      return [['One access port learned 8,000 source MAC addresses in 10 seconds, and the switch began to flood frames.', 'MAC flooding', 'Port security'], ['Several clients received the gateway 10.30.40.66 with a new lease. The network team does not own that device.', 'Rogue DHCP server', 'DHCP snooping'], ['Clients map the IP address of the gateway to the MAC address of a workstation.', 'ARP poisoning', 'Dynamic ARP inspection'], ['A host sent frames with two 802.1Q tags to reach a server in another VLAN.', 'VLAN hopping', 'Unused native VLAN on trunks'], ['The company resolver returns 203.0.113.99 for a bank. The authoritative server returns 192.0.2.30.', 'DNS poisoning', 'DNSSEC validation'], ['An unknown access point in the parking lot broadcasts the company SSID and collects sign-ins.', 'Evil twin', 'WPA3-Enterprise with certificate validation'], ['Forty thousand hosts send UDP traffic that fills the internet circuit.', 'Distributed denial of service', 'Traffic scrubbing by the provider']].map(([q, x, y], i) => [q, cell('a' + i, a, x), cell('c' + i, c, y)]);
    })() },
    { type: 'spot', id: 's', title: 'ARP cache of a client in 10.30.50.0/24', parts: [{ t: '10.30.50.1     00-53-00-77-77-77     dynamic', bad: 1 }, { t: '10.30.50.12    00-53-00-12-AB-01     dynamic' }, { t: '10.30.50.31    00-53-00-31-0C-9D     dynamic' }, { t: '10.30.50.77    00-53-00-77-77-77     dynamic', bad: 1 }, { t: '10.30.50.80    00-53-00-80-5F-22     dynamic' }, { t: '10.30.50.255   FF-FF-FF-FF-FF-FF     static' }] }],
  why: ['Two IP addresses in the cache share one MAC address. The host at 10.30.50.77 claims the address of the gateway, so it receives traffic that clients send to other networks.', 'Dynamic ARP inspection compares ARP messages with the DHCP snooping table and drops false ones.', 'DHCP snooping accepts DHCP offers only from trusted ports.', 'A full MAC address table makes a switch send frames out of every port, where an attacker can capture them.', 'A client that validates the certificate of the RADIUS server refuses to send credentials to an evil twin.', 'The local firewall cannot stop a flood that fills the circuit in front of it. The provider must filter the traffic upstream.']
},
{
  id: 'network-access-control', d: 4, obj: '4.1, 4.3', min: 7, title: 'Set up 802.1X network access control',
  brief: '<p>A university requires each laptop to authenticate before a switch port gives it access. Assign the 802.1X roles, place the process in order, and select the identity services.</p>',
  tasks: [
    pick('a', '802.1X roles', ['Device', 'Role'], ['Authentication server', 'Authenticator', 'Supplicant'], [['Laptop of a staff member', 'Supplicant'], ['Access switch', 'Authenticator'], ['RADIUS server', 'Authentication server']]),
    { type: 'order', id: 'o', title: 'Authentication process', items: ['The laptop connects, and the switch blocks all traffic except 802.1X', 'The switch asks the laptop for its identity', 'The laptop sends its identity to the switch', 'The switch forwards the identity to the RADIUS server', 'The RADIUS server verifies the credentials of the laptop', 'The RADIUS server sends an accept message with a VLAN assignment', 'The switch opens the port in the assigned VLAN'] },
    { type: 'form', id: 'f', title: 'Identity services', fields: [
      sel('rad', 'Port for RADIUS authentication', ['TCP 49', 'UDP 1812', 'TCP 636', 'UDP 514'], 'UDP 1812'), sel('tac', 'Protocol that authorizes each command of a switch administrator', ['LDAP', 'RADIUS', 'SAML', 'TACACS+'], 'TACACS+'),
      sel('saml', 'Standard that provides single sign-on to a cloud application', ['SAML', 'SNMP', 'Syslog', 'TACACS+'], 'SAML'), sel('ldaps', 'Encrypted protocol that queries the directory', ['LDAP, TCP 389', 'LDAPS, TCP 636', 'RDP, TCP 3389'], 'LDAPS, TCP 636')] },
    pick('b', 'Security concepts', ['Description', 'Concept'], ['Data locality', 'Geofencing', 'Honeypot', 'Least privilege', 'Multifactor authentication', 'Role-based access control'], [['A sign-in requires a password and a code from a phone application.', 'Multifactor authentication'], ['Membership in the help desk group gives a user the right to reset passwords.', 'Role-based access control'], ['The VPN refuses sign-ins from outside the country.', 'Geofencing'], ['A decoy server with no business purpose records the actions of attackers.', 'Honeypot'], ['Records of European students remain in a European data center.', 'Data locality'], ['A backup account can read files but cannot change or delete them.', 'Least privilege']])],
  why: ['The supplicant requests access, the authenticator controls the port, and the authentication server makes the decision.', 'The switch does not check the credentials. It relays messages between the laptop and the RADIUS server.', 'RADIUS uses UDP 1812 for authentication and UDP 1813 for accounting. TACACS+ uses TCP 49 and separates authorization from authentication, so it can approve individual commands.', 'Multifactor authentication combines different types of factors. A password is something you know, and a phone is something you have.']
},
/* ================= 5. Network troubleshooting ================= */
{
  id: 'troubleshooting-method', d: 5, obj: '5.1', min: 6, title: 'Apply the troubleshooting methodology',
  brief: '<p>On Monday, the voice phones on floor 3 have no service. A new switch was installed on floor 3 over the weekend. Place the steps of the CompTIA methodology in order, and then match each action of the technician to its step.</p>',
  tasks: [
    { type: 'order', id: 'o', title: 'Troubleshooting methodology', items: ['Identify the problem', 'Establish a theory of probable cause', 'Test the theory to determine the cause', 'Establish a plan of action and identify potential effects', 'Implement the solution or escalate as necessary', 'Verify full system functionality and implement preventive measures', 'Document findings, actions, outcomes, and lessons learned'] },
    pick('a', 'Technician actions', ['Action', 'Step'], ['Identify the problem', 'Establish a theory', 'Test the theory', 'Establish a plan of action', 'Implement the solution', 'Verify functionality', 'Document the findings'], [['Compare the trunk settings with the standard and discover that VLAN 30 is missing.', 'Test the theory'], ['Ask the users what changed since Friday.', 'Identify the problem'], ['Add VLAN 30 to the trunk.', 'Implement the solution'], ['Suspect that the new switch has an incorrect trunk configuration.', 'Establish a theory'], ['Record the cause and the correction in the ticket.', 'Document the findings'], ['Schedule the change for 12:15 and list the users that it affects.', 'Establish a plan of action'], ['Place calls from three phones and add a trunk check to the installation checklist.', 'Verify functionality']]),
    { type: 'form', id: 'f', title: 'Approach', fields: [
      sel('wrong', 'Next action if the test disproves the theory', ['Implement the solution anyway', 'Establish a new theory or escalate', 'Document the findings and close the ticket'], 'Establish a new theory or escalate'),
      sel('bot', 'Approach that checks the cable first and then moves up the OSI model', ['Bottom to top', 'Divide and conquer', 'Top to bottom'], 'Bottom to top'),
      sel('div', 'Approach that starts with a ping to the gateway and then moves up or down', ['Bottom to top', 'Divide and conquer', 'Top to bottom'], 'Divide and conquer')] }],
  why: ['The question about recent changes gathers information, so it belongs to the first step.', 'A theory is a suspected cause. The comparison with the standard confirms it, so the comparison is the test.', 'The plan comes before the change because an edit to a trunk can interrupt other VLANs.', 'The addition to the checklist is a preventive measure, which is part of verification.', 'Divide and conquer starts in the middle of the OSI model. A successful ping proves that layers 1 to 3 work.']
},
{
  id: 'cable-faults', d: 5, obj: '5.2, 1.5', min: 8, title: 'Terminate a cable and interpret tester results',
  brief: '<p>A technician is repairing the cabling in a warehouse. Place the conductors in the order of the T568B standard, and then identify the fault in each test result.</p>',
  tasks: [
    { type: 'order', id: 'o', title: 'T568B connector, pin 1 to pin 8', items: ['White/orange', 'Orange', 'White/green', 'Blue', 'White/blue', 'Green', 'White/brown', 'Brown'] },
    pick('a', 'Cable tester results', ['Result', 'Fault'], ['Electromagnetic interference', 'Excessive length', 'Open circuit', 'Short circuit', 'Split pair', 'Transmit and receive reversed'], [['Pin 4 has no connection at the far end. The other pins are correct.', 'Open circuit'], ['Pins 1 and 2 have continuity with each other.', 'Short circuit'], ['Pins 1 and 2 arrive at pins 3 and 6. Pins 3 and 6 arrive at pins 1 and 2.', 'Transmit and receive reversed'], ['All eight pins are in the correct position. Wires from two different pairs share one circuit, and crosstalk is high.', 'Split pair'], ['The cable measures 128 m, and the signal loss exceeds the limit.', 'Excessive length'], ['The cable passes at night and fails while the elevator motor runs.', 'Electromagnetic interference']]),
    { type: 'form', id: 'f', title: 'Repairs', fields: [
      sel('len', 'Repair for the 128 m run', ['Replace it with a Cat 6 cable', 'Replace it with fiber', 'Terminate it with T568A', 'Set both ends to half duplex'], 'Replace it with fiber'),
      sel('emi', 'Repair for the cable near the elevator', ['Install a crossover cable', 'Install a longer cable', 'Install a shielded cable away from the motor'], 'Install a shielded cable away from the motor'),
      sel('dirt', 'First action for a fiber link with low receive power', ['Clean and inspect the connectors', 'Replace the switch', 'Change the VLAN', 'Raise the MTU'], 'Clean and inspect the connectors'),
      sel('smf', 'Result of a multimode patch cord in a single-mode link', ['Higher speed', 'High signal loss', 'A duplex mismatch', 'No effect'], 'High signal loss')] }],
  why: ['T568B places the orange pair on pins 1 and 2 and the green pair on pins 3 and 6. T568A exchanges the two pairs.', 'An open circuit has no path. A short circuit has a path between conductors that must be separate.', 'A split pair passes a basic continuity test because every pin is connected. The twist no longer cancels noise, so crosstalk rises.', 'Twisted-pair Ethernet has a limit of 100 m. A better copper category does not extend that limit.', 'Dirt on a connector is a common cause of low optical power, and cleaning costs less than replacing parts.']
},
{
  id: 'interface-errors', d: 5, obj: '5.2, 5.5', min: 10, title: 'Repair switch interfaces from the command line',
  brief: '<p>Five devices on switch SW4 have problems. Use <code>show</code> commands to diagnose each interface and correct the three that need a configuration change.</p><ul><li><strong>Fa0/2:</strong> The HVAC controller is slow. Its adapter is fixed at 100 Mbps and full duplex and cannot change.</li><li><strong>Fa0/3:</strong> The port stopped after a visitor connected a small switch. The switch has been removed.</li><li><strong>Fa0/4:</strong> A new printer has no link.</li><li><strong>Fa0/5:</strong> The warehouse PC loses packets.</li><li><strong>Fa0/6:</strong> A new access point does not start.</li></ul>',
  tasks: [
    { type: 'term', id: 't', title: 'Console of SW4', shell: SW4, note: 'Useful commands are show interfaces status, show interfaces fa0/2, and show power inline. Type ? to list the commands for the current mode.',
      goals: [
        { label: 'Display the status of all interfaces', test: s => s.seen.status },
        { label: 'Fa0/2 runs at 100 Mbps and full duplex', test: s => s.ifs['Fa0/2'].speed === '100' && s.ifs['Fa0/2'].duplex === 'full' },
        { label: 'Fa0/3 is enabled and has recovered from the error state', test: s => !s.ifs['Fa0/3'].err && !s.ifs['Fa0/3'].shut },
        { label: 'BPDU guard is still enabled on Fa0/3', test: s => s.ifs['Fa0/3'].guard && !s.ifs['Fa0/3'].err },
        { label: 'Fa0/4 is enabled', test: s => !s.ifs['Fa0/4'].shut },
        { label: 'Display the error counters of Fa0/5', test: s => s.seen['Fa0/5'] },
        { label: 'Display the PoE power use', test: s => s.seen.power }],
      solution: ['enable', 'show interfaces status', 'show interfaces fa0/2', 'show interfaces fa0/5', 'show power inline', 'configure terminal', 'interface fa0/2', 'speed 100', 'duplex full', 'interface fa0/3', 'shutdown', 'no shutdown', 'interface fa0/4', 'no shutdown', 'end', 'show interfaces status', 'write memory'] },
    { type: 'form', id: 'f', title: 'Diagnosis', fields: [
      sel('d2', 'Problem on Fa0/2', ['Duplex mismatch', 'Incorrect VLAN', 'Port security violation', 'Damaged fiber'], 'Duplex mismatch'),
      sel('d3', 'State of Fa0/3 before the repair', ['Administratively down', 'Error disabled', 'Suspended'], 'Error disabled'),
      sel('d5', 'Most likely cause of the errors on Fa0/5', ['An incorrect default gateway', 'An expired DHCP lease', 'A damaged cable or connector', 'A full MAC address table'], 'A damaged cable or connector'),
      sel('d6', 'Reason that the access point on Fa0/6 does not start', ['The port is shut down', 'The remaining PoE budget is too small', 'The access point has the wrong SSID', 'The cable is too short'], 'The remaining PoE budget is too small')] }],
  why: ['A device with a fixed speed and duplex does not negotiate. The switch detects the speed and falls back to half duplex. One side at half duplex and one side at full duplex produce late collisions.', 'BPDU guard placed Fa0/3 in the error-disabled state when it received a message from the small switch. The commands <code>shutdown</code> and <code>no shutdown</code> reset the port after the cause is removed.', 'An administratively down port was shut down by a person, and <code>no shutdown</code> enables it.', 'CRC errors show that frames arrived damaged. The usual causes are a bad cable, a bad connector, or interference.', 'The access point requests 30.0 W, and only 13.8 W remain. The solution is a larger power supply, a PoE injector, or a different switch.']
},
{
  id: 'dhcp-exhaustion', d: 5, obj: '5.3, 5.5', min: 8, title: 'Find the reason that a computer has no lease',
  brief: '<p>The computer WS-318 in VLAN 40 cannot open any network resource. Twelve other computers in VLAN 40 have the same problem. Computers that were on all night still work, and other VLANs are not affected.</p><p>Test the computer, review the DHCP server, and correct the scope.</p>',
  evidence: [{ tab: 'Scope statistics', html: table(['VLAN 40 scope', 'Value'], [['Address range', '10.30.40.100 to 10.30.40.199'], ['Total addresses', '100'], ['Addresses in use', '100'], ['Lease duration', '8 days']]) }, { tab: 'Address plan', html: table(['Range', 'Use'], [['10.30.40.1', 'Default gateway'], ['10.30.40.2 to 10.30.40.99', 'Static addresses'], ['10.30.40.100 to 10.30.40.239', 'Available for DHCP'], ['10.30.40.240 to 10.30.40.254', 'Reserved for network devices']]) }, { tab: 'Observations', html: '<p>About 70 staff computers use VLAN 40. Since last week, 60 visitors a day connect their phones to a wireless network that also uses VLAN 40. Each visitor stays for one day.</p><p>The switch port of WS-318 is up and belongs to VLAN 40. The relay address on the router is correct.</p>' }],
  tasks: [
    { type: 'term', id: 't', title: 'Command Prompt on WS-318', shell: leaseShell, note: 'Type help to list the commands.',
      goals: [{ label: 'Display the full IP configuration', test: s => s.all }, { label: 'Request a new lease', test: s => s.renew }, { label: 'Test the connection to the default gateway', test: s => s.gw }],
      solution: ['ipconfig /all', 'ipconfig /renew', 'ping 10.30.40.1'] },
    { type: 'form', id: 'f', title: 'Diagnosis and correction', fields: [
      sel('apipa', 'Type of the address on WS-318', ['Automatic private address (APIPA)', 'Loopback address', 'Public address', 'Static address'], 'Automatic private address (APIPA)'),
      sel('cause', 'Root cause', ['The default gateway is wrong', 'The switch port is in the wrong VLAN', 'The DHCP scope has no free addresses', 'Two hosts have the same address'], 'The DHCP scope has no free addresses'),
      txt('end', 'New end address that uses all of the DHCP range in the address plan', '10.30.40.239', '10.30.40.199'), sel('lease', 'New lease duration', ['8 hours', '8 days', '30 days'], '8 hours', '8 days'),
      sel('long', 'Best long-term change', ['Assign static addresses to visitor phones', 'Move visitor phones to a separate VLAN', 'Remove the relay address'], 'Move visitor phones to a separate VLAN')] }],
  why: ['Windows assigns an address from 169.254.0.0/16 when no DHCP server answers. That address has no gateway, so the computer reaches nothing outside its own segment.', 'The scope shows 100 of 100 addresses in use. Computers with an active lease still work, which explains why only some users are affected.', 'Each phone holds an address for 8 days, although the visitor leaves after one. Sixty visitors a day fill the scope in a few days.', 'A larger range adds 40 addresses, and an 8-hour lease returns addresses on the same day.', 'A separate VLAN gives visitors their own scope and also keeps their phones away from staff computers.']
},
{
  id: 'routing-fault', d: 5, obj: '5.3, 5.5', min: 9, title: 'Repair the route to a branch office',
  brief: '<p>The branch office expanded from one subnet to two and now uses 10.80.4.0/23. Users at headquarters can reach 10.80.4.20 but cannot reach the new server at 10.80.5.20.</p><ol><li>Display the routing table of the router EDGE.</li><li>Replace the old branch route with one static route that covers the entire /23.</li><li>Test the path to 10.80.5.20.</li><li>Save the configuration.</li></ol>',
  evidence: [{ tab: 'Diagram', html: topo('Headquarters connects to the router EDGE. EDGE connects to the branch router and to the internet provider.', 660, 200, { h: [90, 100, 'Headquarters', '10.30.1.0/24'], e: [320, 100, 'EDGE', '', 1], b: [560, 40, 'Branch router', '10.255.0.2'], i: [560, 160, 'Provider', '198.51.100.1'] }, [['h', 'e'], ['e', 'b'], ['e', 'i']]) }, { tab: 'Trace from a user', html: '<pre>C:\\> tracert -d 10.80.5.20\n\n  1     1 ms     1 ms     1 ms  10.30.1.1\n  2     9 ms     8 ms     9 ms  198.51.100.1\n  3     *        *        *     Request timed out.</pre>' }],
  tasks: [
    { type: 'term', id: 't', title: 'Console of EDGE', shell: EDGE, note: 'Type ? to list the commands for the current mode. Put no before a command to remove it.',
      goals: [
        { label: 'Display the routing table', test: s => s.seen.route },
        { label: 'A static route sends 10.80.4.0/23 to 10.255.0.2', test: s => s.routes.some(r => r.net === '10.80.4.0' && r.len === 23 && r.nh === '10.255.0.2') },
        { label: 'The old /24 route is removed, and the default route remains', test: s => s.routes.length === 2 && s.routes.some(r => !r.len && r.nh === '198.51.100.1') && !s.routes.some(r => r.len === 24) },
        { label: 'A ping to 10.80.5.20 succeeds', test: s => s.ping['10.80.5.20'] === true },
        { label: 'The finished configuration is saved', test: s => s.saved && s.routes.some(r => r.len === 23) }],
      solution: ['enable', 'show ip route', 'configure terminal', 'no ip route 10.80.4.0 255.255.255.0 10.255.0.2', 'ip route 10.80.4.0 255.255.254.0 10.255.0.2', 'end', 'ping 10.80.5.20', 'write memory'] },
    { type: 'form', id: 'f', title: 'Diagnosis', fields: [
      sel('why', 'Reason that EDGE sent the packets to the provider', ['The branch router was down', 'Only the default route matched 10.80.5.20', 'The provider advertised a better route', 'The TTL expired at EDGE'], 'Only the default route matched 10.80.5.20'),
      txt('last', 'Last address in 10.80.4.0/23', '10.80.5.255'),
      sel('tool', 'Test that showed where the packets went', ['arp', 'nslookup', 'tracert', 'ipconfig'], 'tracert')] }],
  why: ['The trace shows 198.51.100.1 at the second hop. Packets for the branch went to the internet provider, so EDGE chose the wrong route.', 'The old route, 10.80.4.0/24, covers only 10.80.4.0 through 10.80.4.255. No specific route matched 10.80.5.20.', 'The mask 255.255.254.0 is a /23. It covers 10.80.4.0 through 10.80.5.255.', 'The older /24 route has the same next hop and is no longer needed. Removing it leaves one route to maintain.']
},
{
  id: 'wireless-problems', d: 5, obj: '5.4', min: 7, title: 'Diagnose wireless and performance problems',
  brief: '<p>Users reported problems in five locations of a distribution center. Use the site survey to select the cause and the correction for each location. Then match each performance symptom to its cause.</p>',
  evidence: [{ tab: 'Site survey', html: table(['Location', 'Survey notes'], [['Conference room', 'AP-2 on channel 6 at -58 dBm. AP-3 on channel 6 at -60 dBm.'], ['Warehouse', 'Strongest signal is AP-7 at -84 dBm. The signal-to-noise ratio is 6 dB.'], ['Break room', 'AP-8 on channel 11 at -52 dBm. The noise rises from 12:00 to 13:00. Laptops and phones have only 2.4 GHz enabled.'], ['Hallway', 'A scanner stays on AP-1 at -80 dBm. AP-4 is at -48 dBm. AP-1 transmits at maximum power.'], ['Test lab', 'AP-5 on channel 3 at -55 dBm. AP-6 on channel 1 at -57 dBm.']]) }],
  tasks: [
    { type: 'grid', id: 'g', title: 'Wireless worksheet', head: ['Location', 'Cause', 'Correction'], rows: (() => {
      const c = ['Adjacent channel overlap', 'Co-channel interference', 'Insufficient coverage', 'Interference from an appliance', 'Late roaming'], x = ['Add an access point', 'Enable 5 GHz on the clients', 'Move AP-3 to channel 11', 'Move AP-5 to channel 6', 'Reduce the transmit power of AP-1'];
      return [['Conference room', 'Co-channel interference', 'Move AP-3 to channel 11'], ['Warehouse', 'Insufficient coverage', 'Add an access point'], ['Break room', 'Interference from an appliance', 'Enable 5 GHz on the clients'], ['Hallway', 'Late roaming', 'Reduce the transmit power of AP-1'], ['Test lab', 'Adjacent channel overlap', 'Move AP-5 to channel 6']].map(([l, a, b], i) => [l, cell('c' + i, c, a), cell('x' + i, x, b)]);
    })() },
    pick('a', 'Performance symptoms', ['Symptom', 'Cause'], ['Congestion', 'Jitter', 'Latency', 'Packet loss'], [['Voice packets arrive at uneven intervals, and the audio breaks up.', 'Jitter'], ['A satellite link adds 600 ms to every request.', 'Latency'], ['A backup fills the 100 Mbps link at 09:00, and every application slows down.', 'Congestion'], ['Two of every 100 packets never arrive, and TCP sends them again.', 'Packet loss']]),
    { type: 'form', id: 'f', title: 'Follow-up', fields: [
      sel('qos', 'Setting that protects voice calls while the backup runs', ['Jumbo frames', 'Quality of service', 'Port mirroring', 'Spanning tree'], 'Quality of service'),
      sel('rssi', 'Strongest signal', ['-48 dBm', '-67 dBm', '-84 dBm'], '-48 dBm')] }],
  why: ['Two access points on the same channel share its airtime. Channels 3 and 1 overlap only in part, which causes errors because the two access points cannot coordinate.', 'A signal of -84 dBm with a signal-to-noise ratio of 6 dB is too weak for reliable data. The warehouse needs another access point.', 'Noise at lunch time in a break room suggests a microwave oven, which transmits near 2.4 GHz. The 5 GHz band avoids it.', 'Each client decides when to roam. The scanner still hears AP-1 because it transmits at maximum power. Lower power makes the scanner move to AP-4 sooner.', 'Latency is delay, and jitter is variation in delay.', 'Signal strength in dBm is negative, and the value closest to zero is the strongest.']
},
{
  id: 'tool-selection', d: 5, obj: '5.5', min: 7, title: 'Select troubleshooting tools and commands',
  brief: '<p>A technician has a list of jobs for the day. Select the hardware or software tool for each job in the first worksheet and the command for each job in the second worksheet.</p>',
  tasks: [
    pick('a', 'Tools', ['Job', 'Tool'], ['Cable tester', 'Network tap', 'Protocol analyzer', 'Speed tester', 'Toner probe', 'Visual fault locator', 'Wi-Fi analyzer'], [['Find one unlabeled cable among 200 cables at a patch panel.', 'Toner probe'], ['Find a break in a fiber patch cord with visible red light.', 'Visual fault locator'], ['Confirm that all eight conductors connect to the correct pins.', 'Cable tester'], ['List the channels that nearby networks use.', 'Wi-Fi analyzer'], ['Copy all traffic from a link without the use of a switch port.', 'Network tap'], ['Read the TCP retransmissions in a saved capture file.', 'Protocol analyzer'], ['Compare the throughput of the internet circuit with the contract.', 'Speed tester']]),
    pick('b', 'Commands', ['Job', 'Command'], ['arp -a', 'dig northgate.example MX', 'netstat -an', 'nmap 10.20.1.15', 'show lldp neighbors detail', 'show mac address-table', 'tcpdump -i eth0 -w day1.pcap', 'tracert 192.0.2.80'], [['Display the mail server records of a domain.', 'dig northgate.example MX'], ['List the open TCP ports of another host.', 'nmap 10.20.1.15'], ['Save the packets on a Linux interface to a file.', 'tcpdump -i eth0 -w day1.pcap'], ['Find the switch port where a MAC address was learned.', 'show mac address-table'], ['Display the model and port of a connected switch from another vendor.', 'show lldp neighbors detail'], ['Find the router where packets stop.', 'tracert 192.0.2.80'], ['List the connections and listening ports of this computer.', 'netstat -an'], ['Display the MAC address that this computer has for its gateway.', 'arp -a']])],
  why: ['A toner places a signal on one cable, and the probe finds that signal in a bundle.', 'A visual fault locator sends red light through the fiber. The light escapes at a break or a sharp bend.', 'A tap copies traffic in hardware. A protocol analyzer displays and decodes the copy.', 'The command nmap examines another host across the network. The command netstat reports only on the local computer.', 'LLDP is an open standard that works between vendors. CDP provides similar information for Cisco devices.', 'Scan only the networks that you have permission to test.']
}
];
