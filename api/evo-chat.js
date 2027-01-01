// Vercel Node.js Function; only this server runtime reads OPENAI_API_KEY.
import { createEvoHandler } from '../server/evoChat.js';

const handle=createEvoHandler();
export default {fetch:handle};
