import { run } from '../pbq-engine/app.js';
import { SIMS, DOMAINS, WEIGHTS } from './sims.js';

run({
  SIMS, DOMAINS, WEIGHTS, key: 'secai-plus-pbqs', name: 'SecAI+',
  intro: `Thirty practice simulations cover the four domains of CompTIA SecAI+ <span class="nb">(CY0-001)</span>. Each one gives you a scenario and the tools to complete it, such as an AI gateway policy, a chatbot attack log, or a Linux command line. You have unlimited attempts, and every simulation includes a solution with an explanation.`,
  legal: `These original practice items follow the published exam objectives. They are not actual exam questions, and they are not legal advice. CompTIA and SecAI+ are trademarks of CompTIA, Inc., which did not review or endorse this site. For the full explanation of a topic, see the free <a href="/secai-course-notes/secai-course-notes.pdf">SecAI+ course notes (PDF)</a>.`
});
