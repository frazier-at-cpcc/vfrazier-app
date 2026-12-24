import { run } from '../pbq-engine/app.js';
import { SIMS, DOMAINS, WEIGHTS } from './sims.js';

run({
  SIMS, DOMAINS, WEIGHTS, key: 'security-plus-pbqs', name: 'Security+',
  intro: `Forty practice simulations cover the five domains of CompTIA Security+ <span class="nb">(SY0-801)</span>. Each one gives you a security ticket and the tools to resolve it. You have unlimited attempts, and every simulation includes a solution with an explanation.`,
  legal: `These original practice items follow the published exam objectives. They are not actual exam questions. CompTIA and Security+ are trademarks of CompTIA, Inc., which did not review or endorse this site.`
});
