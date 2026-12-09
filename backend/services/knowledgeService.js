import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import FAQ from '../models/FAQ.js';
import { isDatabaseConnected } from '../config/database.js';
import { normalizeText } from '../utils/textUtils.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FAQ_DATA_PATH = path.resolve(__dirname, '../data/faqs.json');

let inMemoryFaqs = JSON.parse(fs.readFileSync(FAQ_DATA_PATH, 'utf-8'));

export async function listFaqs({ category, language, q } = {}) {
  let items = inMemoryFaqs;

  if (isDatabaseConnected()) {
    const dbItems = await FAQ.find({}).lean();
    if (dbItems.length > 0) {
      items = dbItems;
    }
  }

  return items.filter((item) => {
    if (category && item.category !== category) return false;
    if (language && item.language !== language) return false;
    if (q) {
      const normQ = normalizeText(q);
      const haystack = normalizeText(
        `${item.question} ${item.answer} ${(item.keywords || []).join(' ')}`
      );
      if (!haystack.includes(normQ)) return false;
    }
    return true;
  });
}

export async function addFaq(payload) {
  const newFaq = {
    id: `demo-faq-${Date.now()}`,
    question: payload.question,
    answer: payload.answer,
    category: payload.category || 'general',
    language: payload.language || 'en',
    keywords: Array.isArray(payload.keywords) ? payload.keywords : [],
    verified: Boolean(payload.verified),
    isDemoData: payload.isDemoData !== undefined ? Boolean(payload.isDemoData) : true,
  };

  if (isDatabaseConnected()) {
    const saved = await FAQ.create(newFaq);
    return saved.toObject();
  }

  inMemoryFaqs = [newFaq, ...inMemoryFaqs];
  return newFaq;
}

export async function searchFaqMatch(query) {
  const normalizedQuery = normalizeText(query);
  if (!normalizedQuery) return null;

  const queryTokens = normalizedQuery.split(' ').filter((token) => token.length > 2);
  const faqs = await listFaqs();

  let bestMatch = null;
  let bestScore = 0;

  for (const faq of faqs) {
    const keywordList = (faq.keywords || []).map((k) => normalizeText(k));
    const questionTokens = normalizeText(faq.question).split(' ').filter((t) => t.length > 2);

    let hits = 0;
    for (const token of queryTokens) {
      if (keywordList.some((kw) => kw.includes(token) || token.includes(kw))) {
        hits += 2;
      } else if (questionTokens.includes(token)) {
        hits += 1;
      }
    }

    const score = queryTokens.length > 0 ? Math.min(1, hits / (queryTokens.length * 1.5)) : 0;
    if (score > bestScore) {
      bestScore = score;
      bestMatch = faq;
    }
  }

  if (!bestMatch || bestScore < 0.25) {
    return null;
  }

  return {
    faq: bestMatch,
    confidence: Number(bestScore.toFixed(2)),
  };
}
