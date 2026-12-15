/*
 * Behaviour of the first screen of the home page (decision record 0026): the
 * tabs of the captures.
 */
import { connectTabs } from "./tabs";

export function startHomeHero() {
  const hero = document.querySelector<HTMLElement>(".home-hero");
  if (!hero) return;

  const tablist = hero.querySelector<HTMLElement>('[role="tablist"]');
  if (tablist) connectTabs(tablist);
}
