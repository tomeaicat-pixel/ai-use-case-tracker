// Values are spelled exactly as the database check constraints expect.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']

export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const DEFAULT_STATUS = 'Idea'

// Tailwind classes for the status badge.
export const STATUS_STYLES = {
  Idea: 'bg-slate-100 text-slate-700 ring-slate-300',
  Testing: 'bg-amber-50 text-amber-800 ring-amber-300',
  'In use': 'bg-emerald-50 text-emerald-800 ring-emerald-300',
  Rejected: 'bg-rose-50 text-rose-700 ring-rose-300',
}
