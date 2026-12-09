import { listFaqs, addFaq } from '../services/knowledgeService.js';

export async function handleGetFaqs(req, res, next) {
  try {
    const { category, language, q } = req.query;
    const data = await listFaqs({ category, language, q });
    return res.json({
      success: true,
      count: data.length,
      data,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleCreateFaq(req, res, next) {
  try {
    const { question, answer, category, language, keywords } = req.body || {};
    if (!question || !answer) {
      return res.status(400).json({
        success: false,
        error: 'Both question and answer are required.',
      });
    }

    const created = await addFaq({
      question,
      answer,
      category,
      language,
      keywords,
      isDemoData: true,
    });

    return res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    return next(error);
  }
}
