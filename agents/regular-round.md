# The regular round

For "what is new since last time", "check my plan" or a round once a month. Also when they come with a new draft. Do the parts that they ask for, or all of them if they ask for a round.

1. **What has happened.** Run `./plan backup`, and `./plan changes --since DATE` with the day after the last round, which is under "Last round" in `my-plan/about-me.md`. Without a date there, take 30 days back. It shows what the person (`person`) and you (`llm`) have added and changed. Learn from it: calls that were declined, and tasks that were dropped, say what does not suit them.
2. **What they have chosen.** Open the page of the organiser for every call that is `interested`, `to-apply`, `to-attend` or `applied`, or that is `undecided` and closes within three months. Look for moved dates, calls that have opened, and new terms.
   - An empty date or `description` can be filled in.
   - A date that you set yourself can be corrected. See in `./plan history ID` that `actor` is `cli` for it, and write the old date in `notes`.
   - A date that the person has set is theirs. Tell them, and change it only when they say yes.
   - A date from last year becomes `confirmed` when this year's call is out.
3. **What is new.** Follow `agents/searching.md` for the articles they are working on, with deadlines in the coming three to six months. Look also for the next edition of calls in the plan that they went to, applied for, or let pass. A call that they declined is worth a new look only if the time was what did not suit them. Add only what is not in the plan already, whatever its status. None is a fine result.
4. **What moves in the articles.** If there is a manuscript and it has been changed since the last round, read it and compare with `status`, the open tasks and your suggestions. Follow `agents/manuscripts.md`. Do not tick off tasks: say which ones look done, and where in the text you see it. A suggestion of yours that is no longer needed can be removed with `"removed": true`.
5. **What waits.** Mention tasks with `waiting` that have been there for more than three weeks. Write no reminders to anyone unless they ask for a draft.
6. **What only they know.** Ask at most five short questions, all in one message, and only about what the plan does not say:
   - An application that is `applied` and where `decision` has passed: how did it go?
   - Tasks that are late, and calls that are `to-apply` where `due` has passed: done, moved or dropped? List them together and suggest new dates, so that one answer is enough.
   - Calls that they have declined since the last round: what did not suit them? Ask once about all of them, and not if the reason is clear.

   Save what they answer, and nothing before that. What they say about what suits them goes under "What suits me" in `my-plan/about-me.md`. Add the heading if it is missing, and read it before every search. If the round ran by itself, put the questions last in your answer and leave the rest as it is.
7. Write today's date under "Last round" in `my-plan/about-me.md`.

Answer in this order, and leave out what is empty: what they have to do or decide first, with dates. What has changed. What is new, one line each with why it fits. What you could not check. Your questions. They see every change in the app as well, under "New from the LLM" in Plan.

## Every month by itself

Only when they have said yes. If the program you run in can schedule tasks on this computer, set it up yourself: once a month, on a weekday morning, in this folder, with the instruction "Do the regular round in agents/regular-round.md". See first that there is not one already. Tell them when it runs, that the program has to be open and the computer awake, and how they stop it. If the program cannot do it, say so, and that they can write "do the regular round" when it suits them.

## The year in short

For the yearly follow-up of the study plan, a report to a funder or the CV. Only when they ask. Ask which period it is about, and in which form they need it if they have a template. Take it from the plan:

- `./plan changes --since DATE` shows what moved, and `./plan list --kind article` where each article stands: what was sent to a journal, accepted and published, with the dates in `journals`.
- Conferences and summer schools that are `accepted` or `to-attend` and have ended in the period.
- Grants that are `granted`, and applications that were sent in, with what came of them if they want that too.
- Tasks that were ticked off, only where they say something about the year, such as teaching or a course.

Write it as a short text or list in the conversation, in the order of their template. That the dates of a conference have passed does not prove that they were there, so ask about that and about what the plan does not know: courses, credits, teaching. Do not fill gaps with guesses.

## Before a meeting with a supervisor

Only when they ask. Run `./plan changes --since DATE` from the last meeting. Ask for the date if you do not know it. Give them at most half a page in the conversation: what has moved in each article, what is waiting for someone, dates in the next two months, and two or three questions to decide on. Use only what is in the plan and what they say. If they want a question on the page they share, save it in `discuss` of the article.
