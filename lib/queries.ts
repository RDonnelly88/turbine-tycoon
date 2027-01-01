import { useMutation } from "@tanstack/react-query";

import { post } from "@/lib/api";

/*
 * Everything the site asks for or sends. Components use these and never fetch for themselves.
 */

/** Sends a note to whoever made this. */
export const useSendNote = () =>
  useMutation({
    mutationFn: (note: { text: string; page: string }) => post("/api/feedback", note),
  });
