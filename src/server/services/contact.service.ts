import { z } from "zod";
import { queue } from "@/server/queue";
import { logger } from "@/server/observability/logger";
import { metrics } from "@/server/observability/metrics";
import { contactBody, type ContactInput } from "@/server/validation/schemas";
import { AppError, zodDetails } from "@/server/errors/AppError";
import { getEnv } from "@/server/config/env";
import { repos } from "@/server/repositories";

/**
 * Spam-protection abstraction.
 * Phase 2: lightweight heuristics (honeypot + link count). No external services.
 * Phase 4+: swap/implement provider (e.g., turnstile) behind the same interface.
 */
export interface SpamFilter {
  check(input: ContactInput): { spam: boolean; reason?: string };
}

export class NullSpamFilter implements SpamFilter {
  check(): { spam: boolean; reason?: string } {
    return { spam: false };
  }
}

export class HeuristicSpamFilter implements SpamFilter {
  check(input: ContactInput): { spam: boolean; reason?: string } {
    if (input.website && input.website.length > 0) return { spam: true, reason: "honeypot" };
    const links = (input.message.match(/https?:\/\//g) ?? []).length;
    if (links > 3) return { spam: true, reason: "too_many_links" };
    if (/(viagra|casino|crypto giveaway)/i.test(input.message)) return { spam: true, reason: "keyword" };
    return { spam: false };
  }
}

export function getSpamFilter(): SpamFilter {
  return getEnv().SPAM_FILTER === "heuristic" ? new HeuristicSpamFilter() : new NullSpamFilter();
}

/**
 * ContactSubmissionService — validates, normalizes, spam-checks and hands the
 * submission to the queue. Phase 3: the queue handler persists via the
 * configured ContactSubmissionRepository (json = dev memory, supabase = DB).
 * Email delivery remains a Phase 4 concern.
 */
export class ContactSubmissionService {
  private readonly spam: SpamFilter;

  constructor(spam: SpamFilter) {
    this.spam = spam;
  }

  normalize(raw: ContactInput): ContactInput {
    const collapse = (s: string) => s.replace(/\s+/g, " ").trim();
    const stripControl = (s: string) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
    return {
      ...raw,
      name: collapse(stripControl(raw.name)),
      contact: stripControl(raw.contact).trim(),
      message: collapse(stripControl(raw.message)),
      topic: raw.topic,
    };
  }

  async submit(payload: unknown): Promise<{ accepted: true; topic: string }> {
    const parsed = contactBody.safeParse(payload);
    if (!parsed.success) {
      throw AppError.validation(zodDetails(parsed.error.issues));
    }

    const input = this.normalize(parsed.data);
    const spam = this.spam.check(input);
    if (spam.spam) {
      // Deliberately indistinguishable from accepted — do not feed spammers signals.
      metrics.increment("contact_spam_total");
      logger.warn("contact_spam_detected", { reason: spam.reason });
      // Phase 3: spam is stored with status=spam so admins can audit it;
      // the HTTP response stays silent.
      // Best effort: a failed write of a spam row must not change the response.
      try {
        await persistSubmission({ ...input, status: "spam" });
      } catch {
        /* already logged + counted in persistSubmission */
      }
      return { accepted: true, topic: input.topic };
    }

    // A real message MUST be stored before we tell the visitor it was accepted.
    // (Previously a failed write was logged and the visitor still saw "success",
    // so a parent's message could vanish silently.)
    try {
      await persistSubmission({ ...input, status: "new" });
    } catch {
      throw AppError.serviceUnavailable("Xabarni saqlab bo‘lmadi. Iltimos, birozdan so‘ng qayta urinib ko‘ring.");
    }
    metrics.increment("contact_accepted_total");
    await notifyTelegram(input);

    return { accepted: true, topic: input.topic };
  }
}

const g = globalThis as unknown as { __m202ContactService?: ContactSubmissionService };

export function getContactService(): ContactSubmissionService {
  if (!g.__m202ContactService) {
    g.__m202ContactService = new ContactSubmissionService(getSpamFilter());
  }
  return g.__m202ContactService;
}

const TOPIC_LABELS: Record<string, string> = {
  admission: "Qabul haqida",
  school: "Maktab haqida",
  documents: "Hujjatlar",
  cooperation: "Hamkorlik",
  other: "Boshqa savol",
};

const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/**
 * Optional Telegram alert so a new parent message is noticed immediately.
 * Opt-in via TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID; failures are logged and never
 * affect the visitor's response or the stored submission. The token is never logged.
 */
async function notifyTelegram(task: { name: string; contact: string; topic: string; message: string }) {
  const env = getEnv();
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return;
  const text = [
    "<b>Yangi murojaat — 202-maktab.uz</b>",
    `Mavzu: ${escapeHtml(TOPIC_LABELS[task.topic] ?? task.topic)}`,
    `Ism: ${escapeHtml(task.name)}`,
    `Aloqa: ${escapeHtml(task.contact)}`,
    "",
    escapeHtml(task.message.slice(0, 1500)),
  ].join("\n");
  try {
    const res = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: "HTML", disable_web_page_preview: true }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      metrics.increment("contact_notify_failed_total");
      logger.warn("contact_notify_failed", { status: res.status });
    }
  } catch (err) {
    metrics.increment("contact_notify_failed_total");
    logger.warn("contact_notify_failed", { error: err instanceof Error ? err.name : "unknown" });
  }
}

type SubmissionTask = { name: string; contact: string; topic: string; message: string; status: "new" | "spam" };

/**
 * Persists the submission via the configured repository (json = in-memory dev
 * store, supabase = PostgreSQL). Logs COUNTS only — never message content, never
 * raw contact data. Rethrows after logging so the caller decides what to tell
 * the visitor.
 */
async function persistSubmission(task: SubmissionTask): Promise<void> {
  try {
    await repos().submissions.save({
      id: "",
      name: task.name,
      contact: task.contact,
      topic: task.topic,
      message: task.message,
      status: task.status,
      source: "website",
      createdAt: new Date().toISOString(),
      handledAt: null,
    });
    logger.info("contact_submission", { topic: task.topic, messageLength: task.message.length, submissionStatus: task.status });
  } catch (err) {
    metrics.increment("contact_persist_failed_total");
    logger.error("contact_persist_failed", { error: err instanceof Error ? err.message : String(err) });
    throw err;
  }
}

/**
 * Kept for the route's import. Submissions are now persisted synchronously in
 * `submit()` (see above), so no queue processor is needed any more; the inline
 * queue was in-process only and could not survive serverless freezes anyway.
 */
export function registerContactQueueHandler() {
  queue.process<SubmissionTask>("contact-submission", persistSubmission);
}
