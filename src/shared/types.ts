export type FilterTarget = 'content' | 'username' | 'location';

export type MatchMode = 'regex' | 'string';

export type FilterAction = 'hide' | 'collapse';

export type BlockMuteAction = 'block' | 'mute';

export interface FilterRule {
  id: string;
  target: FilterTarget;
  matchMode: MatchMode;
  pattern: string;
  action: FilterAction;
  enabled: boolean;
  caseSensitive: boolean;
  createdAt: number;
}

export interface FilterSettings {
  version: number;
  rules: FilterRule[];
  enabled: boolean;
  showHiddenTweets: boolean;
}

export interface TweetMetadata {
  text: string;
  username: string;
  userLocation: string | null;
  element: HTMLElement;
}

export interface BlockMuteRequest {
  action: BlockMuteAction;
  username: string;
}

export interface BlockMuteResult {
  success: boolean;
  error?: string;
}
