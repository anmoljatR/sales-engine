'use strict';

// Writes template text for one product with the Claude API (Claude Haiku 5.5).
// Uses only the app's own ANTHROPIC_API_KEY, from the environment or .env.local,
// and Anthropic's API address: never a developer tool's sign-in or proxy.
// Nothing returned here is used until a person approves it.

const fs = require('node:fs');
const path = require('node:path');
const {AppError} = require('../errors');

const MODEL = 'claude-haiku-5-5';
// US dollars per million tokens (prompts up to 100K tokens).
const PRICE = {input: 0.1, output: 0.5};

// Fields the unlocked templates read. Fields the locked F07 template reads
// (colourName, shortFeatures, festive*) are deliberately absent.
const FIELDS = {
  openingLine: {max: 24, about: 'opening headline, two or three words, e.g. "Craft, reconsidered."'},
  craftHeadline: {lines: 2, max: 12, about: 'two short lines naming the craft technique'},
  detailCaption: {lines: 2, max: 14, about: 'two short lines naming a visible detail'},
  craftLine: {max: 34, about: 'one short supporting sentence about material and making'},
  detailsHeadline: {lines: 3, max: 9, about: 'a headline about details, split over three very short lines'},
  printTitle: {max: 11, about: 'two-word title for the print or surface'},
  printLine: {max: 60, about: 'one sentence describing the print'},
  finishTitle: {lines: 2, max: 11, about: 'two-line title for the finishing'},
  finishLine: {max: 85, about: 'one sentence describing the trim or finishing'},
  completeTitle: {max: 24, about: 'title for the complete product page'},
  lifestyleHook: {lines: 2, max: 24, about: 'a one-word first line (max 9 characters) then a short second line'},
  lifestyleStyle: {max: 16, about: 'short invitation to style it'},
  lifestyleStyleLines: {lines: 2, max: 52, about: 'two lines of styling advice, only from the styling guidance given'},
  lifestyleExpress: {max: 18, about: 'short headline about personal style'},
  lifestyleCallouts: {lines: 4, max: 30, about: 'four short feature labels, each from a listed feature'},
  editionTitle: {max: 22, about: 'a name for this edit'},
};

// Claims a merchant has not verified must never appear.
const BANNED = /₹|\brs\.?\s?\d|%|\boff\b|\bdiscount|\bsale\b|\bfree\b|\blimited\b|\bbest\b|\bguarantee|\bnew arrival|\bhurry\b|\bselling out\b|\bbestseller\b/i;

function readApiKey(env = process.env, root = path.resolve(__dirname, '../..')) {
  if (env.ANTHROPIC_API_KEY) return env.ANTHROPIC_API_KEY;
  try {
    const line = fs.readFileSync(path.join(root, '.env.local'), 'utf8').split(/\r?\n/).find((l) => l.startsWith('ANTHROPIC_API_KEY='));
    return line ? line.slice('ANTHROPIC_API_KEY='.length).trim().replace(/^["']|["']$/g, '') : '';
  } catch {
    return '';
  }
}

// Returns only known fields that pass the checks; the rest are reported.
function checkFields(input = {}) {
  const fields = {};
  const rejected = [];
  for (const [name, rule] of Object.entries(FIELDS)) {
    const raw = input[name];
    if (raw === undefined || raw === '') continue;
    const parts = (Array.isArray(raw) ? raw : String(raw).split('|')).map((p) => String(p).trim()).filter(Boolean);
    const value = parts.join('|');
    if (!parts.length) continue;
    // The text and limit go back with a rejection so a person can correct it.
    const refused = {name, value, max: Math.round(rule.max * 1.4), lines: rule.lines || 1};
    if (BANNED.test(value)) rejected.push({...refused, reason: 'contains an unverified claim or a price'});
    else if (rule.lines && parts.length !== rule.lines) rejected.push({...refused, reason: `needs ${rule.lines} lines`});
    else if (parts.some((p) => p.length > Math.round(rule.max * 1.4))) rejected.push({...refused, reason: 'too long for the design'});
    else fields[name] = value;
  }
  return {fields, rejected};
}

function outputSchema() {
  const properties = Object.fromEntries(
    Object.entries(FIELDS).map(([name, rule]) => [
      name,
      rule.lines
        ? {type: 'array', items: {type: 'string'}, description: `${rule.about}. Exactly ${rule.lines} items, each at most ${rule.max} characters.`}
        : {type: 'string', description: `${rule.about}. At most ${rule.max} characters.`},
    ]),
  );
  return {type: 'object', properties, required: Object.keys(FIELDS), additionalProperties: false};
}

async function writeCopy({product, imageUrl, client}) {
  let anthropic = client;
  if (!anthropic) {
    const apiKey = readApiKey();
    if (!apiKey) throw new AppError(422, 'CLAUDE_KEY_MISSING', 'Add ANTHROPIC_API_KEY to .env.local, then restart the server.');
    const Anthropic = require('@anthropic-ai/sdk');
    anthropic = new Anthropic({apiKey, authToken: null, baseURL: 'https://api.anthropic.com'});
  }
  const facts = {
    name: product.name,
    description: product.description,
    features: product.features,
    styling: product.facts?.styling,
    studio: product.facts?.studio,
  };
  const content = [];
  if (/^https:\/\//.test(imageUrl || '')) content.push({type: 'image', source: {type: 'url', url: imageUrl}});
  content.push({type: 'text', text: `Verified product facts:\n${JSON.stringify(facts, null, 2)}\n\nWrite the advertising text for every field.`});

  let response;
  try {
    response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4000,
      output_config: {effort: 'low', format: {type: 'json_schema', schema: outputSchema()}},
      system: 'You write restrained, premium retail advertising text in British English. Use only the verified facts supplied. The photograph is for tone: do not claim anything from it that the facts do not state. Never mention price, discounts, offers, urgency, popularity, reviews or newness. Respect every character limit.',
      messages: [{role: 'user', content}],
    });
  } catch (err) {
    throw new AppError(502, 'CLAUDE_API_FAILED', `Claude API request failed: ${String(err.message).slice(0, 200)}`);
  }
  if (response.stop_reason !== 'end_turn') throw new AppError(502, 'CLAUDE_INCOMPLETE', `Claude stopped early (${response.stop_reason}). Try again.`);
  let parsed;
  try {
    parsed = JSON.parse(response.content.find((block) => block.type === 'text').text);
  } catch {
    throw new AppError(502, 'CLAUDE_BAD_OUTPUT', 'Claude returned text that could not be read. Try again.');
  }
  const usage = response.usage;
  return {
    ...checkFields(parsed),
    proof: {
      model: response.model,
      requestId: response._request_id || response.id,
      inputTokens: usage.input_tokens,
      outputTokens: usage.output_tokens,
      costUsd: Math.round(usage.input_tokens * PRICE.input + usage.output_tokens * PRICE.output) / 1e6,
    },
  };
}

module.exports = {writeCopy, checkFields, readApiKey, FIELDS, MODEL};
