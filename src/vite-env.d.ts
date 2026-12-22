/// <reference types="vite/client" />

declare module '*.yaml' {
  const pack: { hash: string; data: unknown };
  export default pack;
}
