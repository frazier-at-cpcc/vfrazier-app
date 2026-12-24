import { run } from '../pbq-engine/app.js';
import { SIMS, DOMAINS, WEIGHTS } from './sims.js';

run({
  SIMS, DOMAINS, WEIGHTS, key: 'network-plus-pbqs', name: 'Network+',
  intro: `Thirty practice simulations cover the five domains of CompTIA Network+ <span class="nb">(N10-009)</span>. Each one gives you a scenario and the tools to complete it, such as a switch command line, a firewall rule table, or a site survey. You have unlimited attempts, and every simulation includes a solution with an explanation.`,
  legal: `These original practice items follow the published exam objectives. They are not actual exam questions. CompTIA and Network+ are trademarks of CompTIA, Inc., and Cisco and IOS are trademarks of Cisco Systems, Inc. Neither company reviewed or endorsed this site.`
});
