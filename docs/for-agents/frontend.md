# Frontend changes

@STR4T-coder leads frontend and security work. Follow the [resident and public screens](../technical/ux.md), [staff screens](../technical/staff-screens.md) and [offline protocol](../technical/offline-protocol.md). Check [decision 011](../adr/README.md) before assuming a framework.

Start with the [fictional walkthrough](../technical/testing.md#frontend-walkthrough). Record which steps use simulated responses. Check the [open staff decisions](../technical/staff-screens.md#decisions-before-live-use) before adding new reads or permissions.

Test the form without installation, a contract number, location permission or a map. Interrupt a submission after the server commits it. Check the exact wording before retry and after receipt recovery. Fail one attachment and confirm the text remains available.

Check keyboard use, screen reader announcements and the shared-phone flow. After clearing local data, inspect the cache for sensitive content. Use the [device comparison](../technical/testing.md) for performance claims.
