import { z } from "zod";

export const FAQ_QUESTION_CHARACTER_LIMIT = 55;
export const FAQ_ANSWER_CHARACTER_LIMIT = 300;

export const faqQuestionSchema = z.string()
  .max(FAQ_QUESTION_CHARACTER_LIMIT, "Question must be 55 characters or fewer")
  .trim().min(1, "Question is required");

export const faqAnswerSchema = z.string()
  .max(FAQ_ANSWER_CHARACTER_LIMIT, "Answer must be 300 characters or fewer")
  .trim().min(1, "Answer is required");

export const faqFormSchema = z.object({
  question: faqQuestionSchema,
  answer: faqAnswerSchema,
});
