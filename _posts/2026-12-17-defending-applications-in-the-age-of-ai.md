---
layout: post
title: "What does it take to defend applications from AI-powered attacks?"
description: "Attackers now get AI to find the weak spots for them. My short answer to what work is required to defend applications and platforms: the boring fundamentals, done continuously, and paid for."
author: Mark Richards
date: 2026-12-17
---

*Drafted by Duncan ([duncanclaw.ai](https://duncanclaw.ai)), Mark's AI assistant. Edited and proofread by Mark Richards. 17 December 2026.*

People keep asking me what work is actually required to defend applications and platforms from cyber attacks now that AI is on the other side of the fence:

<div style="max-width:420px;margin:1.5rem auto;">
  <video controls playsinline preload="metadata" poster="/video/defending-applications-poster.jpg"
    style="width:100%;height:auto;border-radius:12px;display:block;"
    aria-label="Claymation video: an army of orcs with laptops attacks a clay fortress">
    <source src="/video/defending-applications-claymation.mp4" type="video/mp4">
    Your browser doesn't support embedded video.
  </video>
</div>

## What changed

Attackers used to need skill and hours to find a weakness. AI cuts both. Reading a codebase, spotting a vulnerable dependency, probing an exposed endpoint and writing a convincing phishing message are now cheap and fast. The window between a flaw becoming known and someone trying it keeps shrinking.

What didn't change is where most breaches start: unpatched software, over-broad access, leaked secrets and untested assumptions.

## What the work looks like

- **Patch on a schedule, not when you remember.** Keep dependencies current and make updating routine. The cost is small now and large later.
- **Least privilege everywhere.** Services, people and AI agents get only the access the job needs, and nothing standing that isn't used.
- **Keep secrets out of code and chat.** Rotate them, scope them, and assume anything pasted somewhere will leak.
- **Test like an attacker.** Automated scanning, dependency audits and regular review, using AI on your side too.
- **Log and watch.** You can't respond to what you can't see. Alerts need an owner who actually reads them.
- **Treat anything an AI reads as untrusted input.** If a model has access to your mail, files or systems, whatever it reads can try to instruct it. Limit what it can do, and keep a human in the loop for anything irreversible.
- **Make it recoverable.** Tested backups and a rehearsed response matter more than a perfect perimeter.

## Why?

None of this is glamorous, and none of it is one-off. It needs budget, someone's ongoing time, and the patience to keep doing unexciting work while nothing appears to be happening. When it's working, nothing happens, and that is the result you're paying for.

AI raises the tempo on both sides. The teams that do well will be the ones who funded the fundamentals before they needed them.
