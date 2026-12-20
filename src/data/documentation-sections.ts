/* The sections of the desktop documentation menu. */
export interface DocumentationSection {
  label: string;
  description: string;
  href: string;
}

export const DOCUMENTATION_SECTIONS: DocumentationSection[] = [
  {
    label: "Overview",
    description: "Choose a starting point for your project.",
    href: "/documentation/",
  },
  {
    label: "Tutorials",
    description: "Run Xila or build your first application.",
    href: "/tutorials/",
  },
  {
    label: "How-to guides",
    description: "Install Xila, package software or contribute.",
    href: "/how-to/",
  },
  {
    label: "Reference",
    description: "Look up exact commands, options and limits.",
    href: "/reference/",
  },
  {
    label: "Explanation",
    description: "Explore the kernel, drivers and libraries.",
    href: "/explanation/",
  },
];
