// The one thing Academy puts at the top. Players, coaches and parents each get a single next step.

export type NextAction = {
  kicker: string;
  title: string;
  detail: string;
  href: string;
  button: string;
};

export function chooseNext(input: {
  fix: { label: string; lessonId: string; lessonTitle: string; passed: boolean } | null;
  assignment: { kind: 'lesson' | 'plan'; title: string; lessonId: string | null } | null;
  planTitle: string | null;
  lesson: { id: string; title: string } | null;
}): NextAction {
  if (input.fix && !input.fix.passed) {
    return {
      kicker: 'Your next drill',
      title: input.fix.label,
      detail: input.fix.lessonTitle,
      href: `/academy/lessons/${input.fix.lessonId}`,
      button: 'Open the drill',
    };
  }
  if (input.assignment?.kind === 'lesson' && input.assignment.lessonId) {
    return {
      kicker: 'From your coach',
      title: input.assignment.title,
      detail: 'Assigned to you',
      href: `/academy/lessons/${input.assignment.lessonId}`,
      button: 'Start',
    };
  }
  if (input.assignment?.kind === 'plan') {
    return {
      kicker: 'From your coach',
      title: input.assignment.title,
      detail: 'A plan is waiting',
      href: '/academy/plan',
      button: 'Open the plan',
    };
  }
  if (input.planTitle) {
    return {
      kicker: 'This week',
      title: input.planTitle,
      detail: 'Your practice plan',
      href: '/academy/plan',
      button: 'Open the plan',
    };
  }
  if (input.lesson) {
    return {
      kicker: 'Start here',
      title: input.lesson.title,
      detail: 'A short lesson',
      href: `/academy/lessons/${input.lesson.id}`,
      button: 'Read it',
    };
  }
  return {
    kicker: 'This week',
    title: 'Make a practice plan',
    detail: 'Tell us what you want to work on',
    href: '/academy/plan',
    button: 'Make a plan',
  };
}
