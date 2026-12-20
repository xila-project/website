# 0030. Present the direction of the project to device makers

- Status: Superseded by 0034
- Date: 2026-12-15
- Source: Recorded (https://github.com/xila-project/website/issues/263)
- Crates: none
- Review trigger: an item of the status list changes its state, the contact address changes, or a claim of the home page goes beyond what the repositories demonstrate

## Context

The home page speaks to developers with humor and the desktop (record 0026). The maintainer added a second audience on 15 December 2026: firmware leads and engineering managers at device makers. Their questions are whether Xila fits their RAM and flash, whether it is secure, and what an integration costs. Xila does not yet answer all of these questions. A page that promises more than the repositories show loses these readers at the first check.

## Decision

- A section "For device makers" follows the runtime comparison. It presents the direction of the project, "Change applications without reflashing the base firmware", and says in the first sentence that this is a direction and not a finished product. It states the problem (a new firmware image for each customization or application change is expensive) and the mechanism under study (a WebAssembly application layer between product logic and a stable device platform).
- A status list gives each item one of three labels: Implemented, Experimental or Planned. Each item links to its source, an issue or a page of the site. The list names the date of the check and the revisions of the repositories (`src/components/home/HomeDeviceMakers.astro`). The status items have no jokes. The section allows one dry line, which Datasheet mode hides.
- The contact path for device makers is `mailto:contact@xila.dev`, which the maintainer chose on 15 December 2026. GitHub and Matrix stay the paths for the community and for contributors.
- These messaging rules apply to the whole home page:
  - Do not promise secure isolation, signed updates on devices, a stable ABI, industrial readiness or portability to other real-time operating systems beyond what is demonstrated.
  - Label browser and native runs as such. They do not validate an embedded device.
  - Publish a measurement only with its board, its commit and its method (record 0029).
  - No testimonials, no names of customers or prospects, no funding or business plan, and no invented numbers.
  - "Try it in your browser" stays the first call to action.

## Status at the first check

Checked on 15 December 2026 against Platforms `0accdb4`, Applications `5b9b64b`, package_manager `5c3c191` and registry `dd09146`.

- Implemented: the package signature and SHA-256 file checks of the `package` command, run on a WT32-SC01 with a local archive and a pinned key on 9 December 2026; the package format and the installer (a WT32-SC01 installed a local archive with a pinned hybrid key on 9 December 2026, package_manager#123); WebAssembly applications from the file system (stress tests of 13 December 2026); the hardware test record.
- Experimental: installs from the live registry, with the checks of the root key, the repository key and the registry entry (no board has run one, Supported hardware records no Wi-Fi traffic, applications#516); hybrid signature checks on the WT32-SC01 Plus (on by default, not measured on the board, package_manager#145).
- Planned: verification of HTTPS server certificates (platforms#186); RAM and flash measurements for each target (workspace#20); firmware updates over the air with rollback on the WT32-SC01 Plus (platforms#349); capability-style file system handles (core#576, in design).
- Not listed: rollback of an application update. No issue tracks it on 15 December 2026, so the list does not announce it.

## Impact on the design priorities

- RAM, flash memory, CPU time: no impact on the devices.
- Page weight: text only.
- Security and stability: the page states the known gaps, for example the unverified HTTPS certificates, next to the features.
- Maintainability: the status list is one array in one component. It must be checked again when one of its issues closes.

## Alternatives that were rejected

- A status list without labels: rejected. A reader cannot tell a demonstrated feature from a plan.
- A contact form: rejected. It needs a service and stores personal data. An email address does not.

## Consequences

- When an issue of the status list closes, move the item, check the other items again, and update the date and the revisions.
- Each new section of the home page follows the messaging rules above.

## References

- `src/components/home/HomeDeviceMakers.astro`, `src/components/home/HomePackages.astro`.
- [0026. Build the home page from the approved "Signal paths" prototype](0026-build-the-home-page-from-the-signal-paths-prototype.md), [0029. Publish the hardware test record from one data file](0029-publish-the-hardware-test-record-from-one-data-file.md).
