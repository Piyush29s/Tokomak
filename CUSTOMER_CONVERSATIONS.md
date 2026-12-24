# Customer conversations

These are paraphrases of three interview notes. The examples and calculations are my interpretation. The notes don’t establish which features changed as a result of a conversation.

**Still needed for each interview:** initials, role, company stage, responsibility for the API bill, approximate monthly spend and currency, duration, three verbatim quotes cleared for publication, and any decision the conversation changed.

## 1. A surprise bill can start with one busy day

The first conversation was about how quickly token charges accumulate when an app or agent runs without a spending limit. The detail that stands out is the timescale. A team can get into trouble in a single day, well before anyone sits down to review the monthly invoice.

Consider a support assistant handling 1,000 tickets a day. If it makes one model call per ticket, that’s 30,000 calls in a 30-day month. Give it an agent loop that averages four calls per ticket and the same queue now generates 120,000 calls. The number of customers hasn’t changed. Someone using ticket volume as the request count would miss three quarters of those calls.

That distinction matters when filling out Tokomak. I’d use the request count from the provider’s usage page and enter the token averages per call. The report can explain what that traffic costs. It can’t stop an agent running in someone else’s application. Tokomak’s own spending cap protects its intake endpoint only.

## 2. A spending limit can interrupt work

The second conversation put a different cost on hitting a limit. A project can be halfway through a task when requests stop going through. Even when the limit is doing exactly what it was set up to do, someone still has to figure out what finished and what needs to run again.

A rate limit and a spending cap can feel identical from the user’s side. The next step depends on which one they hit. Waiting a minute might be enough when requests are arriving too quickly. Repeatedly pressing Retry won’t create room in an exhausted daily budget.

For Tokomak, the useful question is how much work someone loses when extraction fails. If they’ve already described two workloads, making them start with a blank page adds another interruption. The editor keeps the description available during the session and preserves the manual draft. They can enter the missing numbers themselves and still get a report. That fallback matters most when the person has a deadline of their own.

## 3. Paying for the biggest model on the simplest task

The third conversation focused on paying more than necessary for routine work that a smaller model could handle. The useful distinction here is between tasks inside the same product. A team might have a good reason to use a powerful model for customer replies and a much weaker reason to use it for tagging tickets.

I’d start with the tagging job. Take a sample of tickets the team has already labelled and run the cheaper candidate on the same inputs. Check the mistakes by category. Missing an urgent escalation is a much bigger problem than confusing two low-priority tags, even if both count as one error in an accuracy score.

That’s how I’d read the alternatives in Tokomak. The quality tier helps narrow the list of models worth testing. The price difference tells the team what a successful switch could save. The decision still depends on the mistakes they can afford to make. Keeping chat and tagging on separate workload lines lets them change one without committing to a switch for both.
