import type { ModuleGroup } from '../types';
import { FOUNDATIONS_MODULE } from './lessons/foundations';
import { SCALING_MODULE } from './lessons/scaling';
import { DATA_MODULE } from './lessons/data';
import { COMMUNICATION_MODULE } from './lessons/communication';
import { RELIABILITY_MODULE } from './lessons/reliability';
import { ARCHITECTURE_MODULE } from './lessons/architecture';
import { SECURITY_MODULE } from './lessons/security';
import { SHIPPING_MODULE } from './lessons/shipping';
import { SYSTEMS_MODULE } from './lessons/systems';

export const MODULES: ModuleGroup[] = [
  FOUNDATIONS_MODULE,
  SCALING_MODULE,
  DATA_MODULE,
  COMMUNICATION_MODULE,
  RELIABILITY_MODULE,
  ARCHITECTURE_MODULE,
  SECURITY_MODULE,
  SHIPPING_MODULE,
  SYSTEMS_MODULE,
];

export const ALL_LESSONS = MODULES.flatMap((m) => m.lessons.map((l) => ({ ...l, moduleId: m.id })));

export type FlatLesson = (typeof ALL_LESSONS)[number];

export const findLesson = (id: string) => ALL_LESSONS.find((l) => l.id === id) ?? ALL_LESSONS[0];

export const TOTAL_STEPS = ALL_LESSONS.reduce((n, l) => n + l.steps.length, 0);

export const lessonKey = (lessonId: string, stepId: string) => `${lessonId}:${stepId}`;
