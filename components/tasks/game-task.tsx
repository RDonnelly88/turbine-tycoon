"use client";

import { Round, freshGame } from "@/components/floor";
import { Go } from "@/components/ui";
import { useStored } from "@/hooks/use-stored";
import type { Game } from "@/lib/floor";
import type { Answer } from "@/lib/marking";
import { LIVE } from "@/lib/stores";
import type { TaskOf } from "@/lib/tasks";

/** A trading game as part of a day. It counts once it's been played to the end. */
export function GameTask({
  task,
  answer,
  onAnswer,
}: {
  task: TaskOf<"game">;
  answer?: Answer;
  onAnswer: (a: Answer) => void;
}) {
  const { value: live, set } = useStored(LIVE);
  const game = answer?.game ?? (live?.scenario === task.scenario ? live : null);
  if (!game) {
    return (
      <Go className="self-start" onClick={() => set(freshGame(task.scenario))}>
        Start trading
      </Go>
    );
  }
  const onMove = (g: Game) => {
    set(g.ended ? null : g);
    if (g.ended) onAnswer({ game: g });
  };
  return <Round game={game} set={onMove} after={null} />;
}
