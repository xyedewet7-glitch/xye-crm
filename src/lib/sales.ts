// Shared constants for sales & call tracking. Values match DB check constraints.

export const PIPELINE_STAGES = [
  "new",
  "contacted",
  "interested",
  "meeting_booked",
  "proposal_sent",
  "negotiation",
  "won",
  "lost",
  "follow_up",
  "do_not_call",
] as const;
export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const PIPELINE_STAGE_LABEL: Record<PipelineStage, string> = {
  new: "New",
  contacted: "Contacted",
  interested: "Interested",
  meeting_booked: "Meeting booked",
  proposal_sent: "Proposal sent",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
  follow_up: "Follow-up required",
  do_not_call: "Do not call",
};

export const SERVICES = [
  "google_ads",
  "meta_ads",
  "seo",
  "google_reviews",
  "ai_automation",
  "crm_systems",
] as const;
export type Service = (typeof SERVICES)[number];

export const SERVICE_LABEL: Record<Service, string> = {
  google_ads: "Google Ads",
  meta_ads: "Meta Ads",
  seo: "SEO",
  google_reviews: "Google reviews",
  ai_automation: "AI automation",
  crm_systems: "CRM systems",
};

export const CALL_OUTCOMES = [
  "no_answer",
  "answered",
  "qualified",
  "interested",
  "not_interested",
  "callback_requested",
  "meeting_booked",
  "do_not_call",
] as const;
export type CallOutcome = (typeof CALL_OUTCOMES)[number];

export const CALL_OUTCOME_LABEL: Record<CallOutcome, string> = {
  no_answer: "No answer",
  answered: "Answered",
  qualified: "Qualified",
  interested: "Interested",
  not_interested: "Not interested",
  callback_requested: "Callback requested",
  meeting_booked: "Meeting booked",
  do_not_call: "Do not call",
};

/** The same names the website forms use, so reports group them together. */
export const INDUSTRY_SUGGESTIONS = [
  "Roofing",
  "General contractor",
  "Remodeling or home improvement",
  "Siding, windows or exteriors",
  "Septic or excavation",
  "Other construction or trade",
  "Other business",
];

export const COMMON_OBJECTIONS = [
  "Too expensive",
  "Not interested right now",
  "Already have someone",
  "Send me an email",
  "No time",
  "Tried it before, didn't work",
];

export function stageLabel(stage: string | null | undefined) {
  return PIPELINE_STAGE_LABEL[(stage ?? "new") as PipelineStage] ?? stage ?? "New";
}

/** Strip everything except digits and a leading + so tel: links work on iPhone. */
export function telHref(phone: string) {
  return `tel:${phone.trim().replace(/(?!^\+)[^\d]/g, "")}`;
}
