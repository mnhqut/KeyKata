import { z } from 'zod';

export interface Arc {
  label: string;
  to: number;
}

/** Every state Maude reaches from state 0, and the labelled steps out of each. */
export interface Graph {
  states: string[];
  arcs: Arc[][];
}

/** Packs write the steps out of a state as `buy-c 1, buy-a 2`. */
export const graphSchema = z.object({ states: z.array(z.string()), arcs: z.array(z.string()) }).transform(
  ({ states, arcs }): Graph => ({
    states,
    arcs: arcs.map((line) =>
      line === ''
        ? []
        : line.split(', ').map((step) => {
            const [label, to] = step.split(' ');
            return { label, to: Number(to) };
          }),
    ),
  }),
);
