/*
 * Tabs of the home page (WAI-ARIA tabs pattern with automatic activation):
 * a click or the Left, Right, Up, Down, Home and End keys select a tab and
 * show its panel. The markup sets the first state, so the page shows the
 * first panel without this script. The script also gives each panel its role,
 * its name and its place in the focus order: without the script a panel is
 * plain content, not a tab panel without tabs.
 */
export function connectTabs(
  tablist: HTMLElement,
  onSelect?: (tab: HTMLElement) => void,
) {
  const tabs = [...tablist.querySelectorAll<HTMLElement>('[role="tab"]')];
  for (const tab of tabs) {
    const panel = document.getElementById(
      tab.getAttribute("aria-controls") ?? "",
    );
    if (!panel) continue;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", tab.id);
    panel.tabIndex = 0;
  }
  const select = (selected: HTMLElement) => {
    for (const tab of tabs) {
      const isSelected = tab === selected;
      tab.setAttribute("aria-selected", String(isSelected));
      tab.tabIndex = isSelected ? 0 : -1;
      const panel = document.getElementById(
        tab.getAttribute("aria-controls") ?? "",
      );
      if (panel) panel.hidden = !isSelected;
    }
    onSelect?.(selected);
  };
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowUp: -1,
    ArrowRight: 1,
    ArrowDown: 1,
  };
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => select(tab));
    tab.addEventListener("keydown", (event) => {
      let next: HTMLElement | undefined;
      if (event.key === "Home") next = tabs[0];
      else if (event.key === "End") next = tabs.at(-1);
      else if (event.key in steps)
        next = tabs[(index + steps[event.key] + tabs.length) % tabs.length];
      if (!next) return;
      event.preventDefault();
      select(next);
      next.focus();
    });
  });
}
