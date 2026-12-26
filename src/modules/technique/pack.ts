/** Pack of a technique skill: one item that opens the workspace. */
export function techniquePackData(id: string, topic: string, explain: string) {
  return {
    version: '1',
    items: [
      { id: `${id}.${topic}.workspace`, tags: [id, topic], usefulness: 100, input: 'done', explain, setup: { topic } },
    ],
  };
}
