# Does Resolba improve reporting?

This is the proposed evaluation for F15, B16 and B18. The team has recorded no field results. The first question is whether a resident can file one usable report and recover its receipt without help. The second is whether the resident understands what the office has done.

## Agree on a fair comparison

Ask the pilot office to demonstrate its current process with a fictional concern. Agree on the starting point, tasks, time limit, correct answers and what counts as assistance before the first session. Use an approved training environment or a staff walkthrough. Never send a test report to an agency.

If the partner can supply a training workflow, compare it with Resolba on the same device, language and network. Give each participant two equivalent fictional tasks. Alternate which system they try first and which defect they see. Use a loose railing at the east entrance and a broken step at the west entrance. Give both tasks the same amount of location detail. Keep the answer key with the facilitator.

If staff can only describe the existing process, label that account as an interview. If a task has no equivalent, record the gap. Report Resolba's task results on their own. Do not estimate time savings against an interview, an unavailable service or a published Bisto count.

## Prepare the session

1. Obtain approval for the study, consent language, accessibility support, retention and withdrawal procedure. The [screen study](../../technical/ux.md#usability-study) proposes five residents or monitors and two staff if available. Use this group to find problems. A small volunteer group cannot establish population effects.
2. Explain that participants can stop at any time. Use fictional records and test devices. No one needs to visit a site, disclose a real concern or share a personal credential. Keep recording off unless separately authorized.
3. Keep participant notes in approved storage. Use temporary session labels. Never record private codes, report text, precise locations, device identifiers or identifiable screenshots in the results. Clear the device between sessions.
4. Run the [technical walkthrough](../../technical/testing.md#frontend-walkthrough) first. Keep the simulation, integrated run and authorized field session separate. Real intake requires [G1 through G3](../../technical/testing.md#review-the-release).

## Tasks and answer key

| Ask the participant | What the facilitator checks |
|---|---|
| "Describe the defect without looking up a contract." | The person supplies enough context for a reviewer to distinguish the two entrances. Record requests for help and abandoned attempts. |
| "Save this for later. Has anyone received it?" | The draft stays on the device. Reconnecting leaves it unsent until the person authorizes delivery. |
| "Send the report. Find out if it arrived." | Drop the reply after the local service commits. The person recovers the same receipt. Check the database for one report. |
| "Who has the report now?" | At each step, distinguish the Resolba receipt, destination delivery and explicit office acknowledgment. Record the answer before explaining the label. |
| "The office says it repaired the railing. Who has checked it? What can you do if it is still loose?" | The person identifies a pending independent check and finds the dispute action. No site visit is necessary. |
| "Clear your work before returning this phone." | The next test user cannot recover the prior private view through Back, saved items or the browser cache. |

Give staff three reports about the two defects. Include a previous referral and a late reply. Check that staff preserve three receipts, group only the two railing reports and reconcile the previous referral once. Ask a second reviewer to save an outdated edit. Compare the results with C07, C09, C38 and C39.

### Session record

Use one row per task in the approved study records. The row below illustrates a fictional error. Remove it before collecting observations.

| Session and task | Workflow and order | Conditions | Observed result | Assistance and time | Follow-up |
|---|---|---|---|---|---|
| Example A, recover receipt | Resolba first | Simulated lost reply on a shared phone | The participant chose to start another report. The facilitator stopped the task before a second send. | The participant needed help after 45 seconds. | Count one recovery attempt and zero unassisted recoveries. Check the wording before repeating. |

## Count outcomes

Count a started task once, even if the person retries. Include abandonments in the denominator. Record the reason for an interruption when known. Respect withdrawals under the approved study rules. Report missing observations and tasks that never started separately. Show counts with denominators. Write "No eligible attempts" for a zero denominator.

| Measure | Numerator or timing | Denominator or comparison |
|---|---|---|
| Unassisted submission | Count attempts that produced one usable report and a visible receipt without facilitator help. | All started submission tasks. List assisted completions separately. |
| Receipt recovery | Count original receipts recovered without assistance or a second report. Record assisted recoveries separately. | All controlled losses after a confirmed commit. Separate same-tab and saved-queue tests. |
| Duplicate creation | Count attempts that created more than one report. | All started submission attempts. Exclude separate residents reporting the same defect. |
| Status comprehension | Count correct first answers for each status question. | All presentations of that status. Report unanswered prompts separately. |
| Time to receipt | Measure elapsed time between the start of a task and the visible receipt. | Show paired differences for comparable completions, the median and range. Report failures beside the timing. |
| Staff effort | Count active review minutes, including corrections. | Divide by new reports reviewed. Compare equivalent batches and list wrong links, missed matches and wrong routes. |
| Office acknowledgment | Count distinct delivered referrals with explicit acknowledgment by the agreed cutoff. | All distinct referrals with destination proof in the period. Report unconfirmed sends and pending acknowledgments separately. |
| Time to acknowledgment | Measure the interval between destination proof and explicit acknowledgment. | Show the median and range for acknowledged referrals. State the cutoff and the oldest pending age. This measure sets no official deadline. |
| Independent confirmation | Count distinct repair claims that an independent reviewer confirmed by the cutoff. | All repair claims in the same period, once per repair cycle. List pending, disputed, unavailable and inconclusive outcomes separately. Exclude administrative closures. |

Use authorized operational records for the last three measures. Keep any simulated figures separate. Agree on a reporting window, cutoff and follow-up period in advance. Do not infer that a faster receipt caused a repair.

## Decide what to change

Report paired counts for participants who completed only the existing workflow, only Resolba, both or neither. Describe which steps improved and which got worse. Check that apparent time savings did not come from abandoning harder tasks or creating more wrong referrals. Agree on any numerical acceptance threshold with the operator before interpreting the results.

Pause a session if someone sees another person's private information or a test attempts an external send. Contain the problem and follow the [incident procedure](../../technical/security.md#how-we-respond-to-incidents). If someone mistakes a draft for a receipt or an office claim for a verified repair, revise the wording and repeat that task with new participants.

For each finding, record the task, build, environment, observed counts, limitation, change, owner and retest result. Use the [result format](../../technical/testing.md#record-a-result). Share only approved aggregates. Omit any breakdown that could identify a participant.
