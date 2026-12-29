# Verifying a change

Select checks by ID in the [test plan](../technical/testing.md). Use fictional records for repeatable inputs. Keep personal data and live endpoints out of tests.

Run `python specs/check_coverage.py` after changing a requirement, threat or test. Keep the checks in [requirements](../technical/requirements.md) consistent with the trace column in the [test plan](../technical/testing.md). Record [separate procedures](../technical/testing.md#evidence-beyond-the-numbered-scenarios) by requirement ID.

For documentation, check changed links, heading fragments, images, examples and requirement references. For behavior, record the environment, input, expected result, actual result and evidence. Distinguish a walkthrough of the script from a test of a running service.

If implementation or partner access is missing, list the checks you could not run.
