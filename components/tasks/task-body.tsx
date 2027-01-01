import { BalanceTask } from "@/components/tasks/balance-task";
import { ChoiceTask, NoteTask } from "@/components/tasks/choice-task";
import { DispatchTask } from "@/components/tasks/dispatch-task";
import { LimitsTask } from "@/components/tasks/limits-task";
import { ReconTask } from "@/components/tasks/recon-task";
import { SortTask } from "@/components/tasks/sort-task";
import { SplitTask } from "@/components/tasks/split-task";
import { StackTask } from "@/components/tasks/stack-task";
import { SumTask } from "@/components/tasks/sum-task";
import { TicketTask } from "@/components/tasks/ticket-task";
import type { Answer } from "@/lib/marking";
import type { Task } from "@/lib/tasks";

/** Whatever a task asks for, and what came of it once it's answered. */
export function TaskBody({
  task,
  answer,
  onAnswer,
}: {
  task: Task;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const props = { answer, onAnswer };
  switch (task.kind) {
    case "sum":
      return <SumTask task={task} {...props} />;
    case "recon":
      return <ReconTask task={task} {...props} />;
    case "limits":
      return <LimitsTask task={task} {...props} />;
    case "choice":
      return <ChoiceTask task={task} {...props} />;
    case "note":
      return <NoteTask task={task} {...props} />;
    case "stack":
      return <StackTask task={task} {...props} />;
    case "sort":
      return <SortTask task={task} {...props} />;
    case "ticket":
      return <TicketTask task={task} {...props} />;
    case "dispatch":
      return <DispatchTask task={task} {...props} />;
    case "split":
      return <SplitTask task={task} {...props} />;
    case "balance":
      return <BalanceTask task={task} {...props} />;
    default:
      return null;
  }
}
