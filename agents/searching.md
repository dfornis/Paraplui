# Find conferences, summer schools and funding

1. Read the articles and `my-plan/about-me.md`. If the field, university or country is missing, ask in one short message before you search, and write the answers there. If there are no articles, ask what the person is writing. Read what is in the plan already with `--kind conference`, `--kind school` and `--kind grant`. What is `declined` counts as known: do not suggest the same round again. Next year's edition can be suggested if they went to the last one, applied for it or let it pass, or if they declined it because of the time. Give it the same `series`.
2. Search broadly, but then open the page of the organiser or foundation itself. Take dates and terms from there, not from search results or lists. Check that the page is about the right year, that PhD students may apply, and that the person's university and country are eligible.
3. Run `./plan backup` once. Try each record with `preview` and add it with `save`. If the command answers "Here already as", read that record, fill in what is missing and propose what has changed. Use `--force` only for a different call.
4. Collect the whole application period, not only the deadline. The plan draws it from `opens` to `due`, so that the person sees when to start.
   - `opens`: the first day an application can be sent in. `due`: the last day. `decision`: when the answer comes. For conferences and summer schools also `start` and `end`.
   - Grants need this most. The dates are often spread over the call, the instructions for applicants and the list of coming calls, so open all three before you give up.
   - If this year's call is not out, use the dates of the last one moved to the coming year, and write `Date from 2026` in `certainty`.
   - If applications are taken all year, leave the dates empty and write that in `notes`. If a date is not given anywhere, leave it empty and say so in `notes`. Never guess.
5. Fill in `title` (short name and place), `url`, `country` and `description` too. The description says what it is, in one or two sentences of at most 40 words, in the language the person writes in: for a conference or school the subject, who arranges it and what kind of meeting it is, for a grant who gives it and for what. Use your own words, from the page of the organiser, without praise. Dates, costs and terms go elsewhere, and so does why it fits. Do not tie it to an article, not even when it clearly fits one: the person chooses that in the app, and a guess is confusing. `series` is the same word for several rounds of the same call.
6. Set `status` to `undecided`. `certainty` is `confirmed` when the organiser gives this year's date, `awaited` when the call has not been announced, `check-terms` when it is unclear if the person can apply, and otherwise a short explanation, such as `Date from 2026`.
7. Write `notes` as short lines in this order, so that the person can decide without opening the page. Leave out a line only if it does not apply, and write "not given" if you looked and did not find it.
   - Why it fits, and which of their articles you had in mind. One concrete reason, not "relevant to your research". Begin the line with "Why:", or the same word in their language. The app shows it next to the name in the list, so put what matters first.
   - Who can apply, and if this person can, from what is in `my-plan/about-me.md`.
   - What it costs, or how much a grant gives and what it covers.
   - What is needed. For a travel grant also if the abstract has to be accepted before they apply.
   - The date you checked it with the organiser.
   For a travel grant, set `related` to the conference if it is for that one. The app then shows their dates together, and says if the grant closes before the conference answers or answers after it has begun.
8. Say what you added, why it fits and what is uncertain. Eight that fit are better than thirty that might.

If the person asks you to check or complete what is there already, list the grants, conferences and summer schools in the plan that lack `opens`, `due`, `decision` or `description`, and fill in only what is empty. Propose the new date with `./plan propose` if one that is there differs from the page of the organiser.

An example with invented details:

```sh
./plan preview '{"kind":"conference","title":"Example Conference, Uppsala","status":"undecided","url":"https://example.org/2027","opens":"2027-01-15","due":"2027-03-01","decision":"2027-04-10","start":"2027-06-10","end":"2027-06-12","certainty":"confirmed","description":"Yearly meeting of the Example Society for housing research. Two days of short talks in parallel sessions, with a day for PhD students before.","notes":"Why: a session on the method in your article about prices.\nWho can apply: anyone, lower fee for PhD students.\nCosts: 200 euros.\nNeeded: abstract of 300 words.\nChecked with the organiser 2026-12-22."}'
```
