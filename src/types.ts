export type Tone = 'blue' | 'violet' | 'amber' | 'green' | 'red' | 'teal';

export type Metric = { label: string; value: string };

export type LessonStep = {
  id: string;
  short: string;
  kicker: string;
  title: string;
  lead: string;
  points: string[];
  metrics: Metric[];
  focus: string[];
  edges: string[];
  clock: string;
  hold?: number;
};

export type SceneId =
  | 'path'
  | 'pool'
  | 'sessions'
  | 'cache'
  | 'replicas'
  | 'shards'
  | 'ring'
  | 'cluster'
  | 'queue'
  | 'media'
  | 'security'
  | 'services'
  | 'deploy'
  | 'shortener'
  | 'feed'
  | 'chat'
  | 'pipeline';

export type Scene = {
  id: SceneId;
  label: string;
  nodes: TopoNode[];
  edges: TopoEdge[];
  /** Labelled trust/deployment boundaries drawn behind the components. */
  zones?: SceneZone[];
};

export type SceneZone = {
  id: string;
  label: string;
  nodes: string[];
  tone?: Tone;
};

export type Lesson = {
  id: string;
  num: string;
  title: string;
  blurb: string;
  tone: Tone;
  scene: SceneId;
  steps: LessonStep[];
};

export type ModuleGroup = {
  id: string;
  num: string;
  title: string;
  tone: Tone;
  lessons: Lesson[];
};

/**
 * Component symbol vocabulary. Each kind is a recognisable architecture glyph
 * (database cylinder, cache chip, queue stack, server rack, shield, …), the way
 * a draw.io shape library labels its shapes.
 */
export type IconKind =
  | 'database'
  | 'cache'
  | 'bucket'
  | 'queue'
  | 'stream'
  | 'server'
  | 'function'
  | 'container'
  | 'balancer'
  | 'gateway'
  | 'globe'
  | 'cloud'
  | 'monitor'
  | 'user'
  | 'dashboard'
  | 'chip'
  | 'key'
  | 'shield'
  | 'lock'
  | 'ring'
  | 'cluster'
  | 'registry'
  | 'pipeline'
  | 'rocket'
  | 'chat'
  | 'list'
  | 'link'
  | 'chart'
  | 'search'
  | 'network'
  | 'box';

export type TopoNode = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  sub: string;
  tone: Tone;
  /** Optional override; otherwise inferred from the node label. */
  kind?: IconKind;
};

export type TopoEdge = {
  from: string;
  to: string;
  bow: number;
  dashed?: boolean;
  /** Ambient background link: rendered for context, never animated by a step. */
  context?: boolean;
};
