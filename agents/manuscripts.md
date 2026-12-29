# Read manuscripts or abstracts and write about articles

Read only files that the person has pointed out or linked to an article. A manuscript can have co-authors or be confidential. If you are not sure that you may read it, ask first.

## Add articles from a folder

An abstract, a part of a manuscript, a few lines or only a title is enough. Do not ask for the rest. If it was pasted into the conversation, skip the document in step 3.

1. List the files and say which ones you take to be manuscripts, with the latest version of each. Do not choose between versions that look alike.
2. Make an article for each, with `title`, `stage`, `status` and `description`. Set `stage` to what the person says, otherwise `in-progress`. Write in `status` how far it has come, in a few words that the person has said or the file supports, such as "Full draft, discussion missing". If you have only seen an abstract or a part, do not conclude that the rest is missing: ask how far it has come.
3. Make a document (`resource`) with `root`, `path` and the ID of the article in `articles`. Then set `manuscript` on the article to the ID of the document.
4. If the manuscript names co-authors, write them in `coauthors`, without the person themselves.

## The description

- If the field is empty, write it. If there is text already, propose yours with `./plan propose`. The app shows both, and the person chooses.
- Write it as a longer abstract of the article: the question, what drives it, method and data, and what has been shown so far. Keep apart what the study will examine and what it has already shown.
- The first paragraph is shown on its own in Plan, so it has to make sense by itself.
- Follow the language of the manuscript and what is under "How I want texts to be written" in `my-plan/about-me.md`. Use only what is in the material.

## A new draft

If the article has a manuscript already, read both and say in a few sentences what has changed: which gaps are closed, what is new, and what is left. If an open task looks done, say so in your answer and let the person tick it off. Propose a new `status` for the article if the old one no longer holds.

## Tasks

Only when the person asks what is left to do in a draft. Gaps that the manuscript itself points out, such as an empty section or a comment, then become tasks with the status `suggested`. Otherwise mention the most important ones in your answer and save nothing.
