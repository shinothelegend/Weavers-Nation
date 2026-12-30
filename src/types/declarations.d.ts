declare module 'bcryptjs' {
  export function hash(data: string, rounds: number): Promise<string>;
  export function hashSync(data: string, rounds: number): string;
  export function compare(data: string, hash: string): Promise<boolean>;
}
