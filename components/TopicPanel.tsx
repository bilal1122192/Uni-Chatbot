"use client";

/**
 * TopicPanel
 * -----------
 * A sidebar of quick-select topic buttons. Clicking a topic inserts a
 * ready-made starter question that the student can edit (or send as-is).
 *
 * Usage in your chat page:
 *
 *   import TopicPanel from "@/components/TopicPanel";
 *   ...
 *   <TopicPanel onSelectQuestion={(q) => setInput(q)} />
 *
 * Where `setInput` is whatever state setter controls your message
 * textbox value. If your send function lives separately, you can instead
 * call it directly: onSelectQuestion={(q) => sendMessage(q)}
 */

export type Topic = {
  id: string;
  label: string;
  icon: string; // emoji, swap for an icon component if you prefer
  questions: string[];
};

export const TOPICS: Topic[] = [
  {
    id: "admissions",
    label: "Admissions",
    icon: "🎓",
    questions: [
      "What is the eligibility criteria for Computer Engineering admission?",
      "How is the merit list calculated?",
      "What documents are required for admission?",
    ],
  },
  {
    id: "fees",
    label: "Fees & Hostel",
    icon: "💳",
    questions: [
      "What is the semester fee structure?",
      "Is hostel accommodation available?",
      "What happens if I pay the fee after the due date?",
    ],
  },
  {
    id: "faculty",
    label: "Faculty",
    icon: "👩‍🏫",
    questions: [
      "Who is the current chairman of the department?",
      "Who are the faculty members in Computer Engineering?",
      "Who should I approach for an AI-related final year project?",
    ],
  },
  {
    id: "timetable",
    label: "Timetable",
    icon: "🗓️",
    questions: [
      "What are the morning and evening session timings?",
      "How long is a lab lecture?",
      "Which days are classes held?",
    ],
  },
  {
    id: "academics",
    label: "Academic Rules",
    icon: "📋",
    questions: [
      "What is the minimum attendance requirement?",
      "What happens if my attendance is below 75%?",
      "How is GPA calculated?",
    ],
  },
  {
    id: "events",
    label: "Events",
    icon: "🎉",
    questions: [
      "When is the welcome party?",
      "What events happen in the Computer Engineering department?",
      "How does the sports gala points system work?",
    ],
  },
];

export default function TopicPanel({
  onSelectQuestion,
  activeTopicId,
  onSelectTopic,
}: {
  onSelectQuestion: (question: string) => void;
  activeTopicId?: string;
  onSelectTopic?: (topicId: string) => void;
}) {
  return (
    <aside className="w-full sm:w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-3 overflow-y-auto">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400 px-2 mb-2">
        Browse by topic
      </h2>

      <div className="flex flex-col gap-1">
        {TOPICS.map((topic) => {
          const isActive = activeTopicId === topic.id;
          return (
            <div key={topic.id} className="rounded-lg overflow-hidden">
              <button
                onClick={() => onSelectTopic?.(topic.id)}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-lg transition-colors ${
                  isActive
                    ? "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-medium"
                    : "hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-200"
                }`}
              >
                <span aria-hidden>{topic.icon}</span>
                {topic.label}
              </button>

              {isActive && (
                <div className="mt-1 ml-3 mb-2 flex flex-col gap-1 border-l-2 border-blue-200 dark:border-blue-900 pl-3">
                  {topic.questions.map((q) => (
                    <button
                      key={q}
                      onClick={() => onSelectQuestion(q)}
                      className="text-left text-xs text-neutral-600 dark:text-neutral-400 hover:text-blue-700 dark:hover:text-blue-300 py-1"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
}
