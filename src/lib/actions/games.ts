'use server';

import { requireUser } from '@/lib/auth/server';
import {
  getDailyQuizFor, loadGamesState, pickHiloFor, playSpinFor, startHiloFor, submitQuizFor, submitTimingFor,
} from '@/lib/games/daily';

export async function getGamesState() {
  const user = await requireUser();
  return loadGamesState(user.id);
}

export async function playSpin() {
  const user = await requireUser();
  return playSpinFor(user.id);
}

export async function getDailyQuiz() {
  const user = await requireUser();
  return getDailyQuizFor(user.id);
}

export async function submitQuiz(answers: number[]) {
  const user = await requireUser();
  return submitQuizFor(user.id, answers);
}

export async function submitTiming(middled: number) {
  const user = await requireUser();
  return submitTimingFor(user.id, middled);
}

export async function startHilo() {
  const user = await requireUser();
  return startHiloFor(user.id);
}

export async function pickHilo(higher: boolean) {
  const user = await requireUser();
  return pickHiloFor(user.id, higher);
}
