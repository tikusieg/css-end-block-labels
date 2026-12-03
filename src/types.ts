export interface BlockLabel {
  close: number;
  startLine: number;
  endLine: number;
  depth: number;
  local: string;
  resolved: string;
  atRule: boolean;
}
export interface LabelSettings {
  enabled: boolean; languages: string[]; selectorMode: 'resolved' | 'local';
  minLines: number; minDepth: number; showAtRules: boolean; showSingleLine: boolean;
  labelPrefix: string; labelSuffix: string; labelMargin: string; opacity: number;
  maxLabelLength: number; debounceDelay: number;
}
