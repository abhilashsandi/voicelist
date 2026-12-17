import type { TodoList } from './lists/types';

export type ListsResponse = { mode: 'live' | 'demo'; splitter: string; voicebox: boolean; lists: TodoList[] };
